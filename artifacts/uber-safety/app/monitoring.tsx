import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon as Feather } from '@/components/Icon';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { fmtTime, isLive, useApp } from '@/context/AppContext';
import { CheckInCard, PolicyPanel, StageTracker } from '@/components/safety';
import { Btn, Card, F, Header, ListRow, Section, useInsets } from '@/components/ui';

const DATA_USED = [
  { icon: 'navigation' as const, t: 'Route progress', d: 'To notice a change from the planned route' },
  { icon: 'pause-circle' as const, t: 'Stops and speed', d: 'To notice an unusually long stop' },
  { icon: 'clock' as const, t: 'Trip time', d: 'To time check-ins and waiting rules' },
];

/** Safety Monitoring: what is watched, why, the stage, and the rules. */
export default function Monitoring() {
  const c = useColors();
  const { bottom } = useInsets();
  const { trip, contacts } = useApp();
  if (!trip) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background }}>
        <Header title="Safety Monitoring" />
        <View style={st.empty}><Feather name="shield" size={28} color={c.mutedForeground} /><Text style={[st.body, { color: c.mutedForeground }]}>No trip to monitor.</Text></View>
      </View>
    );
  }
  const p = trip.prefs;
  const who = contacts.filter((x) => p.preauthRecipients.includes(x.id)).map((x) => x.name).join(', ');
  const live = isLive(trip);
  const using = live && p.monitoring;
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Header title="Safety Monitoring" sub={live ? 'Simulated · this trip only' : 'Trip ended'} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: bottom + 24, gap: 22 }}>
        <Card><StageTracker trip={trip} /></Card>
        <CheckInCard trip={trip} />

        <Section title="Trip info in use" sub={!live ? 'Data use ended with the trip. Nothing is analyzed now.' : p.monitoring ? 'Used on this device for this trip only. Not shared.' : 'Monitoring is off. None of this is analyzed.'}>
          <Card style={{ gap: 0, paddingVertical: 4 }}>
            {DATA_USED.map((d, i) => <ListRow key={d.t} divider={i > 0} icon={d.icon} title={d.t} sub={d.d} right={<Feather name={using ? 'check' : 'minus'} size={16} color={c.mutedForeground} />} />)}
          </Card>
        </Section>

        <Section title="Your authorization rules">
          <Card style={{ gap: 0, paddingVertical: 4 }}>
            <ListRow icon="shield" title="System monitoring" sub={p.monitoring ? 'On' : 'Off'} />
            <ListRow divider icon="check-square" title="Confirm before" sub={['Need Help', p.confirmOk ? "I'm OK" : '', p.confirmKeep ? 'Keep Monitoring' : ''].filter(Boolean).join(', ')} />
            <ListRow divider icon="users" title="Contact preauthorization" sub={p.contactPreauth ? `On · ${who || 'no recipient'} · after ${p.waitMin} min with a second signal` : 'Off. No one is contacted automatically'} />
          </Card>
          {live ? <Btn testID="monitoring-edit" icon="sliders" label="Edit preferences" variant="secondary" onPress={() => router.push('/preferences')} /> : null}
        </Section>

        {trip.monitor.anomaly ? <PolicyPanel trip={trip} /> : null}

        <Section title="Activity">
          <Card style={{ gap: 8 }}>
            {trip.events.slice(0, 12).map((e, i) => (
              <View key={i} style={st.ev}>
                <Text style={[st.time, { color: c.mutedForeground }]}>{fmtTime(e.t)}</Text>
                <Text style={[st.body, { color: c.foreground, flex: 1 }]}>{e.text}</Text>
              </View>
            ))}
          </Card>
        </Section>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  body: { fontFamily: F.r, fontSize: 13, lineHeight: 18 },
  ev: { flexDirection: 'row', gap: 10 },
  time: { fontFamily: F.m, fontSize: 12, width: 64, lineHeight: 18 },
});
