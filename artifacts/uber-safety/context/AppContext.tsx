import { AppState } from 'react-native';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { evaluateEscalation, EscalationInput } from '@/lib/safety-policy';
import {
  AnomalyKind, CURRENT_LOCATION, DEFAULT_CONTACTS, DEFAULT_RIDERS, DEFAULT_SETTINGS, DRIVER, DURATION_LABELS, ME, PLACES, Person, Phase,
  REPLIES, SafetyPrefs, Settings, ShareConfig, Trip, TripEvent, VEHICLES, isExpired, isLive, riderLabel,
} from './fixtures';
import { loadStore, saveStore } from './storage';

export * from './fixtures';

export type Scenario = 'normal' | 'route' | 'stop' | 'noResponse' | 'arrival';
export const SCENARIOS: { id: Scenario; label: string; hint: string }[] = [
  { id: 'normal', label: 'Normal Ride', hint: 'Routine monitoring, no check-in' },
  { id: 'route', label: 'Route Deviation', hint: 'Opens a discreet check-in' },
  { id: 'stop', label: 'Unexpected Stop', hint: 'Opens a discreet check-in' },
  { id: 'noResponse', label: 'No Response', hint: 'Leave the card unanswered, then use the controls' },
  { id: 'arrival', label: 'Safe Arrival', hint: 'Ends the trip and closes all sharing' },
];

export function escalationInput(t: Trip): EscalationInput {
  const a = t.monitor.anomaly;
  return {
    tripLive: isLive(t), monitoringOn: t.prefs.monitoring, anomalyOpen: !!a && !a.closed,
    response: a?.response ?? 'none', waitedMin: a?.waitedMin ?? 0, thresholdMin: t.prefs.waitMin,
    extraSignal: !!a?.extraSignal, preauthorized: t.prefs.contactPreauth, recipientCount: t.prefs.preauthRecipients.length, fieldCount: t.prefs.preauthFields.length,
    alreadyEscalated: !!t.monitor.escalation,
  };
}

type Ctx = {
  storageStatus: { state: 'loading' | 'saving' | 'saved' | 'error'; failure: 'load' | 'save' | null };
  retryPersistence: () => void;
  me: Person; riders: Person[]; contacts: Person[]; settings: Settings; history: Trip[];
  riderId: string; rider: Person; origin: string; destination: string; vehicleId: string; trip: Trip | null;
  setRiderId: (id: string) => void; addRider: (p: Omit<Person, 'id'>) => void; removeRider: (id: string) => void;
  addContact: (p: Omit<Person, 'id'>) => void; removeContact: (id: string) => void;
  setOrigin: (s: string) => void; setDestination: (s: string) => void; setVehicleId: (s: string) => void;
  updateSettings: (s: Partial<Settings>) => void; updateDefaultPrefs: (p: Partial<SafetyPrefs>) => void; clearHistory: () => void;
  book: (prefs: SafetyPrefs) => void; startTrip: () => void; cancelTrip: () => void; completeTrip: () => void; dismissTrip: () => void;
  updateTripPrefs: (p: Partial<SafetyPrefs>) => void;
  startSharing: (c: ShareConfig) => void; checkSharing: () => boolean; stopSharing: (reason?: string) => void;
  runScenario: (s: Scenario) => void; respond: (r: 'ok' | 'keep') => void; requestHelp: () => void; resolveEscalation: () => void;
  advanceWait: () => void; toggleSignal: () => void;
  logQuiet: (text: string) => void; sendChat: (text: string) => void;
};
const AppCtx = createContext<Ctx | null>(null);

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const ev = (t: Trip, text: string, kind: TripEvent['kind']): Trip => ({ ...t, events: [{ t: Date.now(), text, kind }, ...t.events] });

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [riders, setRiders] = useState<Person[]>(DEFAULT_RIDERS);
  const [contacts, setContacts] = useState<Person[]>(DEFAULT_CONTACTS);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [history, setHistory] = useState<Trip[]>([]);
  const [riderId, setRiderId] = useState<string>('me');
  const [origin, setOrigin] = useState<string>(CURRENT_LOCATION);
  const [destination, setDestination] = useState<string>('');
  const [vehicleId, setVehicleId] = useState<string>('x');
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [readFailed, setReadFailed] = useState(false);
  const [retryVersion, setRetryVersion] = useState(0);
  const [storageStatus, setStorageStatus] = useState<Ctx['storageStatus']>({ state: 'loading', failure: null });
  const writeQueue = useRef<Promise<void>>(Promise.resolve());
  const contactsRef = useRef(contacts); contactsRef.current = contacts;
  const keepRef = useRef(settings.keepHistory); keepRef.current = settings.keepHistory;

  const restoreStore = useCallback(async () => {
    setStorageStatus((s) => ({ state: 'loading', failure: s.failure }));
    try {
      const d = await loadStore();
      if (d) { setRiders(d.riders); setContacts(d.contacts); setSettings(d.settings); setHistory(d.history); }
      setReadFailed(false);
      setRetryVersion((v) => v + 1);
    } catch {
      setReadFailed(true);
      setStorageStatus({ state: 'error', failure: 'load' });
    } finally {
      setLoaded(true);
    }
  }, []);
  useEffect(() => { void restoreStore(); }, [restoreStore]);
  useEffect(() => {
    // Never overwrite unread saved data with session defaults.
    if (!loaded || readFailed) return;
    let current = true;
    setStorageStatus((s) => ({ state: 'saving', failure: s.failure }));
    // Serialize writes so a slower, older snapshot cannot overwrite a newer one.
    const write = writeQueue.current.then(() => saveStore({ riders, contacts, settings, history }));
    writeQueue.current = write.catch(() => {});
    write.then(
      () => { if (current) setStorageStatus({ state: 'saved', failure: null }); },
      () => { if (current) setStorageStatus({ state: 'error', failure: 'save' }); },
    );
    return () => { current = false; };
  }, [loaded, readFailed, retryVersion, riders, contacts, settings, history]);

  const retryPersistence = () => {
    if (storageStatus.state === 'loading' || storageStatus.state === 'saving') return;
    if (readFailed) { void restoreStore(); return; }
    setStorageStatus((s) => ({ state: 'saving', failure: s.failure }));
    setRetryVersion((v) => v + 1);
  };

  const rider = riderId === 'me' ? ME : riders.find((r) => r.id === riderId) ?? ME;
  const patch = useCallback((fn: (t: Trip) => Trip) => setTrip((t) => (t ? fn(t) : t)), []);
  const live = (fn: (t: Trip) => Trip) => patch((t) => (isLive(t) ? fn(t) : t));
  const names = (ids: string[]) => contactsRef.current.filter((p) => ids.includes(p.id)).map((p) => p.name).join(', ') || 'no one';

  const tryEscalate = (t: Trip): Trip => {
    const a = t.monitor.anomaly;
    const valid = contactsRef.current.map((p) => p.id);
    const rec = t.prefs.preauthRecipients.filter((x) => valid.includes(x));
    if (!a || !rec.length || !t.prefs.preauthFields.length) return t;
    if (!evaluateEscalation({ ...escalationInput(t), recipientCount: rec.length }).allowed) return t;
    return ev({ ...t, monitor: { ...t.monitor, escalation: { kind: 'auto', at: Date.now(), anomalyId: a.id, recipients: rec } } },
      `Preauthorized simulated notice to ${names(rec)} (no message actually sent)`, 'escalation');
  };

  const finish = (t: Trip, phase: Phase): Trip => {
    const now = Date.now();
    const a = t.monitor.anomaly;
    let n: Trip = { ...t, phase, endedAt: now, monitor: { ...t.monitor, anomaly: a ? { ...a, closed: true } : null, endedAt: now } };
    if (n.sharing?.active) {
      n = ev({ ...n, sharing: { ...n.sharing, active: false, endedAt: now, endReason: phase === 'completed' ? 'Stopped automatically when the trip ended' : 'Stopped automatically when the trip was cancelled' } }, 'Location sharing stopped; no further updates', 'share');
    }
    n = ev(n, 'Safety monitoring ended', 'alert');
    n = ev(n, phase === 'completed' ? 'Arrived at destination' : 'Trip cancelled', 'trip');
    if (keepRef.current) setHistory((h) => [n, ...h.filter((x) => x.id !== n.id)].slice(0, 30));
    return n;
  };

  const raise = (t: Trip, kind: AnomalyKind, note: string): Trip => {
    let n: Trip = t.phase === 'pickup' ? ev({ ...t, phase: 'onTrip' }, 'Picked up, trip started', 'trip') : t;
    if (!n.prefs.monitoring) return ev(n, `${note} detected, but monitoring is off so no check-in was shown`, 'alert');
    n = { ...n, monitor: { ...n.monitor, checkIns: n.monitor.checkIns + 1, escalation: null, anomaly: { id: uid(), kind, at: Date.now(), response: 'none', waitedMin: 0, extraSignal: false, closed: false } } };
    return ev(n, `${note}: discreet check-in shown`, 'alert');
  };

  const expire = useCallback(() => {
    setTrip((t) => {
      if (!t?.sharing?.active || !isExpired(t.sharing)) return t;
      return ev({ ...t, sharing: { ...t.sharing, active: false, endedAt: t.sharing.expiresAt, endReason: `Stopped automatically after ${DURATION_LABELS[t.sharing.config.duration]}` } }, 'Sharing duration reached, stopped automatically', 'share');
    });
  }, []);
  useEffect(() => {
    const iv = setInterval(expire, 5000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') expire(); });
    return () => { clearInterval(iv); sub.remove(); };
  }, [expire]);

  const value: Ctx = {
    storageStatus, retryPersistence,
    me: ME, riders, contacts, settings, history, riderId, rider, origin, destination, vehicleId, trip,
    setRiderId,
    addRider: (p) => { const id = uid(); setRiders((r) => [...r, { ...p, id }]); setRiderId(id); },
    removeRider: (id) => { setRiders((r) => r.filter((x) => x.id !== id)); if (riderId === id) setRiderId('me'); },
    addContact: (p) => setContacts((c) => [...c, { ...p, id: uid() }]),
    removeContact: (id) => {
      setContacts((c) => c.filter((x) => x.id !== id));
      contactsRef.current = contactsRef.current.filter((x) => x.id !== id);
      live((t) => {
        let n: Trip = { ...t, prefs: { ...t.prefs, preauthRecipients: t.prefs.preauthRecipients.filter((x) => x !== id) } };
        const sh = n.sharing;
        if (sh?.active && sh.config.recipients.includes(id)) {
          const rec = sh.config.recipients.filter((x) => x !== id);
          n = rec.length
            ? ev({ ...n, sharing: { ...sh, config: { ...sh.config, recipients: rec } } }, 'Removed contact no longer receives sharing', 'share')
            : ev({ ...n, sharing: { ...sh, config: { ...sh.config, recipients: rec }, active: false, endedAt: Date.now(), endReason: 'Stopped because the last recipient was removed' } }, 'Sharing stopped: no recipients left', 'share');
        }
        return n;
      });
      setSettings((s) => ({ ...s, safety: { ...s.safety, preauthRecipients: s.safety.preauthRecipients.filter((x) => x !== id) } }));
    },
    setOrigin, setDestination, setVehicleId,
    updateSettings: (s) => setSettings((o) => ({ ...o, ...s })),
    updateDefaultPrefs: (p) => setSettings((o) => ({ ...o, safety: { ...o.safety, ...p } })),
    clearHistory: () => setHistory([]),
    book: (prefs) => {
      const vehicle = VEHICLES.find((v) => v.id === vehicleId) ?? VEHICLES[0];
      const now = Date.now();
      setTrip({
        id: uid(), origin, destination: destination || PLACES[0].name, vehicle, rider, driver: DRIVER,
        phase: 'searching', createdAt: now, sharing: null, prefs, monitor: { anomaly: null, escalation: null, checkIns: 0 },
        chat: [{ id: uid(), from: 'system', text: 'Simulated chat. Messages stay on this device and never reach a real driver.', t: now }],
        events: [
          { t: now, text: prefs.monitoring ? `Safety monitoring on. Contact preauthorization ${prefs.contactPreauth ? 'on' : 'off'}` : 'Safety monitoring off for this trip', kind: 'alert' },
          { t: now, text: `Ride requested for ${riderLabel(rider)} (simulated)`, kind: 'trip' },
        ],
      });
    },
    startTrip: () => live((t) => t.phase === 'onTrip' ? t : ev({ ...t, phase: t.phase === 'searching' ? 'pickup' : 'onTrip' }, t.phase === 'searching' ? `${t.driver.name} accepted and is heading to pickup` : 'Picked up, trip started', 'trip')),
    cancelTrip: () => live((t) => finish(t, 'cancelled')),
    completeTrip: () => live((t) => finish(t, 'completed')),
    dismissTrip: () => { setTrip(null); setDestination(''); },
    updateTripPrefs: (p) => live((t) => tryEscalate(ev({ ...t, prefs: { ...t.prefs, ...p } }, 'Safety preferences updated for this trip', 'alert'))),
    startSharing: (config) => live((t) => ev({ ...t, sharing: { active: true, config, startedAt: Date.now(), expiresAt: config.duration === 'trip' ? undefined : Date.now() + Number(config.duration) * 60000 } }, `Started sharing with ${config.recipients.length} contact${config.recipients.length > 1 ? 's' : ''} (simulated)`, 'share')),
    stopSharing: (reason = 'You stopped sharing') => patch((t) => t.sharing?.active ? ev({ ...t, sharing: { ...t.sharing, active: false, endedAt: Date.now(), endReason: reason } }, 'Sharing stopped', 'share') : t),
    checkSharing: () => { expire(); return !!trip?.sharing?.active && !isExpired(trip.sharing) && isLive(trip); },
    runScenario: (s) => {
      if (s === 'arrival') { live((t) => finish(t.phase === 'onTrip' ? t : { ...t, phase: 'onTrip' }, 'completed')); return; }
      if (s === 'normal') {
        live((t) => {
          const a = t.monitor.anomaly;
          const n: Trip = t.phase === 'pickup' ? { ...t, phase: 'onTrip' } : t;
          return ev({ ...n, monitor: { ...n.monitor, escalation: null, anomaly: a ? { ...a, closed: true } : null } }, 'Normal ride: routine monitoring only', 'alert');
        });
        return;
      }
      live((t) => raise(t, s === 'route' ? 'route' : 'stop', s === 'route' ? 'Route deviation' : s === 'stop' ? 'Unexpected stop' : 'No Response demo (unexpected stop)'));
    },
    respond: (r) => live((t) => {
      const a = t.monitor.anomaly;
      if (!a || a.closed) return t;
      return ev({ ...t, monitor: { ...t.monitor, anomaly: { ...a, response: r, closed: r === 'ok' } } }, r === 'ok' ? "You answered I'm OK. Check-in closed" : 'You answered Keep Monitoring. No one is contacted', 'alert');
    }),
    requestHelp: () => live((t) => {
      const a = t.monitor.anomaly;
      return ev({ ...t, monitor: { ...t.monitor, anomaly: a && !a.closed ? { ...a, response: 'help' } : a, escalation: { kind: 'user', at: Date.now(), anomalyId: a?.id, recipients: [] } } },
        'You confirmed Need Help: simulated support request (no call or message made)', 'escalation');
    }),
    resolveEscalation: () => live((t) => {
      const a = t.monitor.anomaly;
      return ev({ ...t, monitor: { ...t.monitor, escalation: null, anomaly: a ? { ...a, closed: true, response: a.response === 'none' ? 'ok' : a.response } : null } }, 'You marked yourself safe. Escalation ended', 'escalation');
    }),
    advanceWait: () => live((t) => {
      const a = t.monitor.anomaly;
      if (!a || a.closed) return t;
      return tryEscalate(ev({ ...t, monitor: { ...t.monitor, anomaly: { ...a, waitedMin: a.waitedMin + 1 } } }, `Demo: simulated wait advanced to ${a.waitedMin + 1} min`, 'alert'));
    }),
    toggleSignal: () => live((t) => {
      const a = t.monitor.anomaly;
      if (!a || a.closed) return t;
      return tryEscalate(ev({ ...t, monitor: { ...t.monitor, anomaly: { ...a, extraSignal: !a.extraSignal } } }, a.extraSignal ? 'Demo: extra signal removed' : 'Demo: extra anomaly signal added', 'alert'));
    }),
    logQuiet: (text) => live((t) => ev(t, text, 'quiet')),
    sendChat: (text) => {
      const tripId = trip?.id;
      live((t) => ({ ...t, chat: [...t.chat, { id: uid(), from: 'me', text, t: Date.now() }] }));
      setTimeout(() => live((t) => t.id !== tripId ? t : ({ ...t, chat: [...t.chat, { id: uid(), from: 'driver', text: REPLIES[Math.floor(Math.random() * REPLIES.length)], t: Date.now() }] })), 1400);
    },
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp must be used inside AppProvider');
  return c;
}
