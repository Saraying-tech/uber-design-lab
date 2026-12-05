import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CURRENT_LOCATION, DEFAULT_CONTACTS, DEFAULT_PREFS, DEFAULT_RIDERS, DEFAULT_SETTINGS, DRIVER, Duration, ME, PURPOSES,
  Person, SafetyPrefs, Settings, ShareField, Trip, TripEvent, VEHICLES,
} from './fixtures';

/**
 * Storage v2 (English). The legacy "anxin-v1" store is never modified or deleted;
 * it stays as a raw archive. On first load (no v2 yet) we build English data from it:
 * user-created riders/contacts and user-entered addresses are kept verbatim, known
 * seeded names/places are translated, legacy trips become English history entries
 * with generic event labels by kind, and settings are validated field by field.
 */
export const KEY = 'uber-design-lab-v2';
const LEGACY = 'anxin-v1';
const SEEDED = ['r1', 'r2', 'c1', 'c2', 'c3'];
const REL: Record<string, string> = { 家人: 'Family', 朋友: 'Friend', 室友: 'Roommate', 同事: 'Coworker', 妹妹: 'Family' };
const NAMES: Record<string, string> = { 林知夏: 'Maya Chen', 周以宁: 'Lena Park', 陈思远: 'Jordan Ellis', 妈妈: 'Priya Shah', 许安: 'Sam Okafor', 我: 'Me', 王师傅: DRIVER.name };
const PLACE: Record<string, string> = {
  静安嘉里中心: 'Ferry Building', 上海虹桥站: 'SFO Terminal 2', 新天地: 'Dolores Park', 徐家汇书院: 'SF Public Library', 武康路: 'Valencia Street',
  '当前位置 · 愚园路 1088 弄': CURRENT_LOCATION,
};
const OLD_PURPOSES = ['让同伴知道我安全到达', '晚间独自乘车时有人留意', '前往不熟悉的地点'];
const FIELDS: ShareField[] = ['eta', 'route', 'vehicle', 'driver', 'live'];
const EVENT_LABEL: Record<string, string> = { trip: 'Trip update', share: 'Sharing update', alert: 'Safety notice', quiet: 'Private note', escalation: 'Escalation update' };

export type Stored = { riders: Person[]; contacts: Person[]; settings: Settings; history: Trip[] };

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const fields = (v: unknown, d: ShareField[]) => (Array.isArray(v) ? (v.filter((x) => FIELDS.includes(x)) as ShareField[]) : d);

function fixPrefs(p: any): SafetyPrefs {
  const d = DEFAULT_PREFS;
  if (!p || typeof p !== 'object') return { ...d };
  return {
    monitoring: bool(p.monitoring, d.monitoring), confirmOk: bool(p.confirmOk, d.confirmOk), confirmKeep: bool(p.confirmKeep, d.confirmKeep),
    contactPreauth: bool(p.contactPreauth, d.contactPreauth),
    preauthRecipients: Array.isArray(p.preauthRecipients) ? p.preauthRecipients.filter((x: unknown) => typeof x === 'string') : [],
    preauthFields: fields(p.preauthFields, d.preauthFields),
    waitMin: typeof p.waitMin === 'number' && p.waitMin > 0 ? p.waitMin : d.waitMin,
  };
}

function fixSettings(s: any): Settings {
  const d = DEFAULT_SETTINGS;
  if (!s || typeof s !== 'object') return { ...d, safety: { ...DEFAULT_PREFS } };
  return {
    defaultFields: fields(s.defaultFields, d.defaultFields), routineNotices: bool(s.routineNotices, d.routineNotices),
    askEachTrip: true, keepHistory: bool(s.keepHistory, d.keepHistory), safety: fixPrefs(s.safety),
  };
}

const person = (p: any): Person => ({
  id: String(p?.id ?? 'unknown'), name: NAMES[p?.name] ?? String(p?.name ?? 'Unknown'), phone: p?.id === 'me' ? ME.phone : String(p?.phone ?? ''),
  relation: p?.relation ? REL[p.relation] ?? p.relation : undefined,
});
const userOnly = (list: unknown): Person[] => (Array.isArray(list) ? list.filter((p) => p && !SEEDED.includes(p.id)).map(person) : []);
const place = (v: unknown) => (typeof v === 'string' ? PLACE[v] ?? v : 'Unknown place');

function migrateTrip(t: any): Trip | null {
  if (!t || typeof t !== 'object' || !t.id) return null;
  const vehicle = VEHICLES.find((v) => v.id === t.vehicle?.id) ?? VEHICLES[0];
  const sh = t.sharing;
  const purposeIdx = sh ? OLD_PURPOSES.indexOf(sh.config?.purpose) : -1;
  const ended = typeof t.endedAt === 'number' ? t.endedAt : t.createdAt;
  const events: TripEvent[] = (Array.isArray(t.events) ? t.events : []).map((e: any) => {
    const kind: TripEvent['kind'] = ['trip', 'share', 'alert', 'quiet', 'escalation'].includes(e?.kind) ? e.kind : 'trip';
    return { t: typeof e?.t === 'number' ? e.t : ended, kind, text: `${EVENT_LABEL[kind]} (migrated)` };
  });
  return {
    id: String(t.id), origin: place(t.origin), destination: place(t.destination), vehicle,
    rider: person(t.rider ?? ME), driver: DRIVER, phase: t.phase === 'cancelled' ? 'cancelled' : 'completed',
    createdAt: typeof t.createdAt === 'number' ? t.createdAt : Date.now(), endedAt: ended,
    sharing: sh ? {
      active: false, startedAt: sh.startedAt ?? ended, expiresAt: sh.expiresAt, endedAt: sh.endedAt ?? ended, endReason: 'Stopped (migrated record)',
      config: {
        recipients: Array.isArray(sh.config?.recipients) ? sh.config.recipients : [], fields: fields(sh.config?.fields, []),
        purpose: purposeIdx >= 0 ? PURPOSES[purposeIdx] : typeof sh.config?.purpose === 'string' ? sh.config.purpose : PURPOSES[0],
        duration: (['trip', '30', '60'].includes(sh.config?.duration) ? sh.config.duration : 'trip') as Duration,
      },
    } : null,
    prefs: { ...DEFAULT_PREFS, monitoring: false }, monitor: { anomaly: null, escalation: null, checkIns: 0, endedAt: ended },
    chat: [], events,
  };
}

export async function loadStore(): Promise<Stored | null> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw) {
    const d = JSON.parse(raw);
    return {
      riders: Array.isArray(d.riders) ? d.riders : DEFAULT_RIDERS,
      contacts: Array.isArray(d.contacts) ? d.contacts : DEFAULT_CONTACTS,
      settings: fixSettings(d.settings),
      history: Array.isArray(d.history) ? d.history.filter((t: Trip) => t && t.prefs && t.monitor) : [],
    };
  }
  const old = await AsyncStorage.getItem(LEGACY);
  if (!old) return null;
  const d = JSON.parse(old);
  return {
    riders: [...DEFAULT_RIDERS, ...userOnly(d.riders)],
    contacts: [...DEFAULT_CONTACTS, ...userOnly(d.contacts)],
    settings: fixSettings(d.settings),
    history: (Array.isArray(d.history) ? d.history : []).map(migrateTrip).filter((t: Trip | null): t is Trip => !!t),
  };
}

// Callers must await this promise: a rejected write is never a saved setting.
export async function saveStore(s: Stored): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}
