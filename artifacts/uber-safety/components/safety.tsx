import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useColors } from '@/hooks/useColors';
import {
  ANOMALY_LABELS, FIELD_LABELS, Person, SafetyPrefs, SCENARIOS, Scenario, ShareField, Stage, Trip, WAIT_OPTIONS,
  escalationInput, fmtTime, isLive, stageOf, useApp,
} from '@/context/AppContext';
import { evaluateEscalation } from '@/lib/safety-policy';
import { Btn, Card, Check, Chip, DecorativeIcon as Feather, F, IconCircle, ListRow, Pill, Press, Toggle, tap } from '@/components/ui';

const STAGES: { id: Exclude<Stage, 'off' | 'ended'>; label: string; desc: string }[] = [
  { id: 'monitoring', label: 'Monitoring', desc: 'The system quietly watches trip progress. Nothing is shared.' },
  { id: 'alerting', label: 'Alerting', desc: 'Something looks unusual. Only you are asked to check in.' },
  { id: 'escalation', label: 'Escalation', desc: 'Support follows rules you set or confirmed. Simulated only.' },
];

export function StageTracker({ trip, compact }: { trip: Trip; compact?: boolean }) {
  const c = useColors();
  const stage = stageOf(trip);
  const idx = STAGES.findIndex((s) => s.id === stage);
  const tones = { monitoring: c.success, alerting: c.warning, escalation: c.destructive };
  const cur = STAGES[idx];
  return (
    <View accessible accessibilityLabel={`Safety stage: ${stage}. ${cur?.desc ?? (stage === 'off' ? 'Monitoring is off.' : 'Monitoring ended with the trip.')}`} style={{ gap: 8 }}>
      <View style={sx.track}>
        {STAGES.map((s, i) => {
          const on = i === idx;
          const past = idx >= 0 && i < idx;
          return (
            <View key={s.id} style={sx.seg}>
              <View style={[sx.bar, { backgroundColor: on ? tones[s.id] : past ? c.mutedForeground : c.secondary }]} />
              <Text style={[sx.segT, { color: on ? c.foreground : c.mutedForeground, fontFamily: on ? F.s : F.r }]}>{s.label}</Text>
            </View>
          );
        })}
      </View>
      {!compact ? (
        <Text style={[sx.small, { color: c.mutedForeground }]}>
          {stage === 'off' ? 'Monitoring is off for this trip. You can still use Need Help at any time.' : stage === 'ended' ? 'Monitoring ended with the trip.' : cur?.desc}
        </Text>
      ) : null}
    </View>
  );
}

export function MonitoringBar({ trip, onPress }: { trip: Trip; onPress: () => void }) {
  const c = useColors();
  const stage = stageOf(trip);
  const map = {
    off: { icon: 'shield-off' as const, tone: 'muted' as const, t: 'Safety monitoring off' },
    monitoring: { icon: 'shield' as const, tone: 'success' as const, t: 'Safety monitoring on' },
    alerting: { icon: 'alert-circle' as const, tone: 'warning' as const, t: 'Check-in open' },
    escalation: { icon: 'life-buoy' as const, tone: 'danger' as const, t: 'Escalation (simulated)' },
    ended: { icon: 'shield' as const, tone: 'muted' as const, t: 'Monitoring ended' },
  }[stage];
  return (
    <Press testID="trip-monitoring" label={`${map.t}. Open safety monitoring`} onPress={onPress} style={[sx.mBar, { backgroundColor: c.card }]} scale={0.99}>
      <IconCircle icon={map.icon} tone={map.tone} size={36} />
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={[sx.t, { color: c.foreground }]}>{map.t}</Text>
        <StageTracker trip={trip} compact />
      </View>
      <Feather name="chevron-right" size={18} color={c.mutedForeground} />
    </Press>
  );
}

type Pending = 'ok' | 'keep' | 'help' | null;
const CONFIRM_TEXT: Record<Exclude<Pending, null>, { q: string; yes: string }> = {
  ok: { q: "Close this check-in and mark that you're OK?", yes: "Yes, I'm OK" },
  keep: { q: 'Keep monitoring without contacting anyone?', yes: 'Keep Monitoring' },
  help: { q: 'Request simulated support? This is your choice, separate from any automatic rule. No real call or message is made.', yes: 'Request support' },
};

export function CheckInCard({ trip }: { trip: Trip }) {
  const a = trip.monitor.anomaly;
  if (!isLive(trip)) return null;
  if (trip.monitor.escalation) return <EscalationCard trip={trip} />;
  if (!a || a.closed) return null;
  return <OpenCheckIn key={a.id} trip={trip} />;
}

function OpenCheckIn({ trip }: { trip: Trip }) {
  const c = useColors();
  const { respond, requestHelp } = useApp();
  const [pending, setPending] = useState<Pending>(null);
  const a = trip.monitor.anomaly!;
  const L = ANOMALY_LABELS[a.kind];
  const act = (r: Exclude<Pending, null>) => {
    if (r === 'help') { tap('medium'); requestHelp(); }
    else { tap('success'); respond(r); }
    setPending(null);
  };
  const ask = (r: Exclude<Pending, null>) => {
    const needs = r === 'help' || (r === 'ok' && trip.prefs.confirmOk) || (r === 'keep' && trip.prefs.confirmKeep);
    if (needs) setPending(r); else act(r);
  };
  return (
    <Animated.View entering={FadeInDown.springify().damping(18)} style={[sx.card, { backgroundColor: c.background, borderColor: c.warning }]}>
      <View style={sx.head}>
        <IconCircle icon={L.icon} tone="warning" size={32} />
        <View style={{ flex: 1 }}>
          <Text style={[sx.t, { color: c.foreground }]}>{a.response === 'keep' ? 'Still keeping watch' : L.title}</Text>
          <Text style={[sx.small, { color: c.mutedForeground }]}>{a.response === 'keep' ? 'You chose Keep Monitoring. No one is contacted.' : L.body}</Text>
        </View>
        <Pill text="Check-in" tone="warning" />
      </View>
      <Text style={[sx.fine, { color: c.mutedForeground }]}>Only you see this. Your driver is not notified. Not answering is never treated as danger on its own.</Text>
      {pending ? (
        <Animated.View entering={FadeIn} style={[sx.confirm, { backgroundColor: c.card }]}>
          <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[sx.body, { color: c.foreground }]}>{CONFIRM_TEXT[pending].q}</Text>
          <View style={sx.btns}>
            <Btn testID="checkin-confirm-cancel" size="md" label="Cancel" variant="secondary" style={sx.grow} onPress={() => setPending(null)} />
            <Btn testID={`checkin-confirm-${pending}`} size="md" label={CONFIRM_TEXT[pending].yes} variant={pending === 'help' ? 'danger' : 'primary'} style={sx.grow} onPress={() => act(pending)} />
          </View>
        </Animated.View>
      ) : (
        <View style={sx.btns}>
          <Btn testID="checkin-ok" size="md" icon="check" label="I'm OK" variant="primary" style={sx.grow} onPress={() => ask('ok')} />
          {a.response !== 'keep' ? <Btn testID="checkin-keep" size="md" icon="eye" label="Keep Monitoring" variant="secondary" style={sx.grow} onPress={() => ask('keep')} /> : null}
          <Btn testID="checkin-help" size="md" icon="life-buoy" label="Need Help" variant="outline" style={sx.grow} onPress={() => ask('help')} />
        </View>
      )}
    </Animated.View>
  );
}

function EscalationCard({ trip }: { trip: Trip }) {
  const c = useColors();
  const { contacts, resolveEscalation } = useApp();
  const e = trip.monitor.escalation!;
  const who = contacts.filter((p) => e.recipients.includes(p.id)).map((p) => p.name).join(', ');
  return (
    <Animated.View entering={FadeInDown} style={[sx.card, { backgroundColor: c.destructiveSoft, borderColor: c.destructive }]}>
      <View style={sx.head}>
        <IconCircle icon="life-buoy" tone="danger" size={32} />
        <View style={{ flex: 1 }}>
          <Text style={[sx.t, { color: c.foreground }]}>{e.kind === 'user' ? 'Support requested (simulated)' : 'Preauthorized notice (simulated)'}</Text>
          <Text style={[sx.small, { color: c.foreground }]}>
            {e.kind === 'user'
              ? `You confirmed Need Help at ${fmtTime(e.at)}. In a real product, support options would open here.`
              : `All conditions you preauthorized were met at ${fmtTime(e.at)}. Simulated notice to ${who || 'your contacts'} with: ${trip.prefs.preauthFields.map((f) => FIELD_LABELS[f].title).join(', ')}.`}
          </Text>
        </View>
      </View>
      <Text style={[sx.fine, { color: c.destructive }]}>Simulation only. No call, message or emergency service was contacted. In a real emergency, call your local emergency number.</Text>
      <Btn testID="escalation-resolve" size="md" icon="check" label="I'm safe now, end escalation" variant="secondary" onPress={() => { tap('success'); resolveEscalation(); }} />
    </Animated.View>
  );
}

export function PolicyPanel({ trip }: { trip: Trip }) {
  const c = useColors();
  const { advanceWait, toggleSignal } = useApp();
  const a = trip.monitor.anomaly;
  const d = evaluateEscalation(escalationInput(trip));
  const open = !!a && !a.closed && isLive(trip);
  return (
    <Card style={{ gap: 8 }}>
      <View style={sx.head}>
        <Text style={[sx.t, { color: c.foreground, flex: 1 }]}>Conditional escalation</Text>
        <Pill text={trip.monitor.escalation ? 'Escalated' : d.allowed ? 'Allowed' : 'Blocked'} tone={trip.monitor.escalation ? 'danger' : d.allowed ? 'warning' : 'muted'} icon={d.allowed || trip.monitor.escalation ? 'unlock' : 'lock'} />
      </View>
      <Text style={[sx.small, { color: c.mutedForeground }]}>Automatic support needs every condition below. Silence alone never escalates.</Text>
      {d.checks.map((k) => (
        <View key={k.id} accessible accessibilityLabel={`${k.label}. ${k.met ? 'Condition met' : 'Condition not met'}. ${k.detail}`} style={sx.check}>
          <Feather accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" name={k.met ? 'check-circle' : 'circle'} size={16} color={k.met ? c.success : c.mutedForeground} />
          <Text style={[sx.ckT, { color: c.foreground }]}>{k.label}</Text>
          <Text style={[sx.ckD, { color: c.mutedForeground }]}>{k.detail}</Text>
        </View>
      ))}
      <Text style={[sx.body, { color: c.foreground }]}>{d.summary}</Text>
      {open ? (
        <View style={[sx.demo, { borderColor: c.border }]}>
          <Text style={[sx.eyebrow, { color: c.mutedForeground }]}>DEMO CONTROLS</Text>
          <View style={sx.btns}>
            <Btn testID="demo-wait" size="md" icon="clock" label={`+1 min wait (${a!.waitedMin})`} variant="secondary" style={sx.grow} onPress={advanceWait} />
            <Btn testID="demo-signal" size="md" icon="activity" label={a!.extraSignal ? 'Extra signal: on' : 'Extra signal: off'} variant={a!.extraSignal ? 'primary' : 'secondary'} style={sx.grow} onPress={toggleSignal} />
          </View>
        </View>
      ) : (
        <Text style={[sx.fine, { color: c.mutedForeground }]}>Demo controls appear while a check-in is open.</Text>
      )}
    </Card>
  );
}

export function DemoPanel({ trip, onScenario, onCancel }: { trip: Trip; onScenario: (s: Scenario) => void; onCancel: () => void }) {
  const c = useColors();
  const { startTrip } = useApp();
  const ready = trip.phase === 'pickup' || trip.phase === 'onTrip';
  return (
    <View style={[sx.demo, { borderColor: c.border }]}>
      <Text style={[sx.eyebrow, { color: c.mutedForeground }]}>DEMO MODE · SIMULATED SCENARIOS</Text>
      {!ready ? <Text style={[sx.small, { color: c.mutedForeground }]}>Scenarios unlock once a driver is matched.</Text> : null}
      <View style={sx.wrap}>
        {SCENARIOS.map((s) => (
          <Press key={s.id} testID={`demo-${s.id}`} label={s.label} disabled={!ready} onPress={() => onScenario(s.id)} style={[sx.sc, { backgroundColor: c.card }]}>
            <Text style={[sx.scT, { color: c.foreground }]}>{s.label}</Text>
            <Text style={[sx.scD, { color: c.mutedForeground }]}>{s.hint}</Text>
          </Press>
        ))}
      </View>
      <View style={sx.btns}>
        {trip.phase === 'pickup' ? <Btn testID="demo-board" size="md" icon="log-in" label="Simulate pickup" variant="secondary" style={sx.grow} onPress={startTrip} /> : null}
        <Btn testID="demo-cancel" size="md" icon="x" label="Cancel trip" variant="outline" style={sx.grow} onPress={onCancel} />
      </View>
    </View>
  );
}

/** Shared safety preference editor used before booking, during a trip and in Account. */
export function PrefsForm({ value, onChange, contacts, locked }: { value: SafetyPrefs; onChange: (p: Partial<SafetyPrefs>) => void; contacts: Person[]; locked?: boolean }) {
  const c = useColors();
  const togRec = (id: string) => onChange({ preauthRecipients: value.preauthRecipients.includes(id) ? value.preauthRecipients.filter((x) => x !== id) : [...value.preauthRecipients, id] });
  const togField = (f: ShareField) => onChange({ preauthFields: value.preauthFields.includes(f) ? value.preauthFields.filter((x) => x !== f) : [...value.preauthFields, f] });
  return (
    <View style={{ gap: 22 }}>
      <View style={{ gap: 6 }}>
        <Text style={[sx.h, { color: c.foreground }]}>1  System monitoring</Text>
        <Card>
          <ListRow icon="shield" iconTone="success" title="Let the system watch trip progress" sub="Uses route, speed and stops to spot unusual moments. Shared with no one."
            right={<Toggle testID="pref-monitoring" label="System monitoring" disabled={locked} value={value.monitoring} onChange={(v) => onChange({ monitoring: v })} />} />
        </Card>
      </View>

      <View style={{ gap: 6 }}>
        <Text style={[sx.h, { color: c.foreground }]}>2  Ask me to confirm before</Text>
        <Card style={{ gap: 0 }}>
          <ListRow title="Need Help: requesting support" sub="Always confirmed. Cannot be turned off." right={<Feather name="lock" size={16} color={c.mutedForeground} />} />
          <ListRow divider title="I'm OK: closing a check-in" right={<Toggle testID="pref-confirm-ok" label="Confirm I'm OK" disabled={locked} value={value.confirmOk} onChange={(v) => onChange({ confirmOk: v })} />} />
          <ListRow divider title="Keep Monitoring" right={<Toggle testID="pref-confirm-keep" label="Confirm Keep Monitoring" disabled={locked} value={value.confirmKeep} onChange={(v) => onChange({ confirmKeep: v })} />} />
        </Card>
      </View>

      <View style={{ gap: 6 }}>
        <Text style={[sx.h, { color: c.foreground }]}>3  Contact preauthorization</Text>
        <Text style={[sx.small, { color: c.mutedForeground }]}>Separate from monitoring. Off by default. Monitoring alone never contacts anyone.</Text>
        <Card style={{ gap: 0 }}>
          <ListRow icon="users" title="Allow a simulated notice to contacts" sub="Only if I don't respond, the wait passes AND a second signal appears"
            right={<Toggle testID="pref-preauth" label="Contact preauthorization" disabled={locked} value={value.contactPreauth} onChange={(v) => onChange({ contactPreauth: v })} />} />
        </Card>
        {value.contactPreauth ? (
          <Animated.View entering={FadeIn} style={{ gap: 14, marginTop: 6 }}>
            <Text style={[sx.sub, { color: c.foreground }]}>Who</Text>
            <Card style={{ gap: 0, paddingVertical: 4 }}>
              {contacts.length === 0 ? <Text style={[sx.small, { color: c.mutedForeground, paddingVertical: 10 }]}>Add a trusted contact in Account first.</Text> : null}
              {contacts.map((p, i) => (
                <ListRow key={p.id} testID={`pref-rec-${p.id}`} checked={value.preauthRecipients.includes(p.id)} disabled={locked} divider={i > 0} title={p.name} sub={`${p.relation ?? 'Contact'} · demo contact`}
                  onPress={locked ? undefined : () => togRec(p.id)} right={<Check on={value.preauthRecipients.includes(p.id)} />} />
              ))}
            </Card>
            <Text style={[sx.sub, { color: c.foreground }]}>What they would receive</Text>
            <Card style={{ gap: 0, paddingVertical: 4 }}>
              {(Object.keys(FIELD_LABELS) as ShareField[]).map((f, i) => (
                <ListRow key={f} testID={`pref-field-${f}`} checked={value.preauthFields.includes(f)} disabled={locked} divider={i > 0} title={FIELD_LABELS[f].title} sub={FIELD_LABELS[f].desc}
                  onPress={locked ? undefined : () => togField(f)} right={<Check on={value.preauthFields.includes(f)} />} />
              ))}
            </Card>
            <Text style={[sx.sub, { color: c.foreground }]}>Wait before considering a notice</Text>
            <View style={sx.wrap}>
              {WAIT_OPTIONS.map((m) => <Chip key={m} testID={`pref-wait-${m}`} label={`${m} min`} on={value.waitMin === m} disabled={locked} onPress={() => onChange({ waitMin: m })} />)}
            </View>
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

const sx = StyleSheet.create({
  track: { flexDirection: 'row', gap: 6 },
  seg: { flex: 1, gap: 4, minWidth: 0 },
  bar: { height: 4, borderRadius: 2 },
  segT: { fontSize: 11 },
  mBar: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14 },
  card: { borderRadius: 14, borderWidth: 1.5, padding: 14, gap: 10 },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  t: { fontFamily: F.s, fontSize: 15 },
  h: { fontFamily: F.b, fontSize: 17 },
  sub: { fontFamily: F.s, fontSize: 14 },
  body: { fontFamily: F.r, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: F.r, fontSize: 13, lineHeight: 18 },
  fine: { fontFamily: F.r, fontSize: 12, lineHeight: 17 },
  btns: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grow: { flexGrow: 1, flexBasis: 128 },
  confirm: { borderRadius: 12, padding: 12, gap: 10 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', minHeight: 24 },
  ckT: { fontFamily: F.m, fontSize: 13 },
  ckD: { fontFamily: F.r, fontSize: 12, flexBasis: '100%', paddingLeft: 24 },
  demo: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: 12, gap: 10 },
  eyebrow: { fontFamily: F.s, fontSize: 10, letterSpacing: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sc: { flexGrow: 1, flexBasis: 140, minHeight: 56, borderRadius: 12, padding: 10, justifyContent: 'center' },
  scT: { fontFamily: F.s, fontSize: 14 },
  scD: { fontFamily: F.r, fontSize: 11, marginTop: 2 },
});
