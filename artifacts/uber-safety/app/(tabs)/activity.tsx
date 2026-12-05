import React, { useState } from 'react';
import { Alert, FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import { Icon as Feather } from '@/components/Icon';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useApp, Trip, FIELD_LABELS, fmtDate } from '@/context/AppContext';
import { F, Pill, Press, useInsets } from '@/components/ui';


function TripCard({ t }: { t: Trip }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const s = t.sharing;
  return (
    <Press testID={`history-${t.id}`} onPress={() => setOpen(!open)} style={[st.card, { backgroundColor: c.card }]} scale={0.99}>
      <View style={st.row}>
        <View style={[st.ic, { backgroundColor: c.background }]}><Feather name="navigation" size={18} color={c.foreground} /></View>
        <View style={{ flex: 1 }}>
          <Text style={[st.t, { color: c.foreground }]}>{t.destination}</Text>
          <Text style={[st.s, { color: c.mutedForeground }]}>{fmtDate(t.createdAt)} · {t.vehicle.name} · ${t.vehicle.price.toFixed(2)}</Text>
        </View>
        <Feather name={open ? 'chevron-up' : 'chevron-down'} size={18} color={c.mutedForeground} />
      </View>
      <View style={[st.row, { gap: 6, flexWrap: 'wrap' }]}>
        <Pill text={t.phase === 'completed' ? 'Completed' : 'Cancelled'} tone={t.phase === 'completed' ? 'success' : 'muted'} />
        {t.rider.id !== 'me' ? <Pill text={`Rider: ${t.rider.name}`} /> : null}
        {s ? <Pill icon="share-2" text="Sharing stopped" tone="accent" /> : <Pill icon="eye-off" text="Not shared" />}
      </View>
      {open ? (
        <View style={{ gap: 10, marginTop: 4 }}>
          {s ? (
            <View style={[st.box, { backgroundColor: c.background }]}>
              <Text style={[st.bh, { color: c.foreground }]}>Sharing record</Text>
              <Text style={[st.bl, { color: c.mutedForeground }]}>Purpose: {s.config.purpose}</Text>
              <Text style={[st.bl, { color: c.mutedForeground }]}>Shared: {s.config.fields.map((f) => FIELD_LABELS[f].title).join(', ')}</Text>
              <Text style={[st.bl, { color: c.mutedForeground }]}>Ended: {s.endReason ?? 'n/a'}</Text>
            </View>
          ) : null}
          {t.events.slice().reverse().map((e, i) => (
            <View key={i} style={st.ev}>
              <View style={[st.evDot, { backgroundColor: e.kind === 'escalation' ? c.destructive : e.kind === 'alert' ? c.warning : e.kind === 'share' || e.kind === 'quiet' ? c.accent : c.foreground }]} />
              <Text style={[st.evT, { color: c.foreground }]}>{e.text}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </Press>
  );
}

export default function Activity() {
  const c = useColors();
  const { top, bottom } = useInsets();
  const { history, clearHistory, settings } = useApp();
  const clear = () => {
    if (Platform.OS === 'web') { clearHistory(); return; }
    Alert.alert('Clear local history?', 'Only demo data on this device is deleted.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: clearHistory }]);
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <FlatList
        data={history}
        keyExtractor={(t) => t.id}
        scrollEnabled={history.length > 0}
        contentContainerStyle={{ paddingTop: top + 12, paddingBottom: bottom + 110, paddingHorizontal: 20, gap: 12, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={{ gap: 6, marginBottom: 10 }}>
            <View style={st.row}>
              <Text style={[st.h1, { color: c.foreground, flex: 1 }]}>Activity</Text>
              {history.length ? <Press testID="history-clear" label="Clear history" onPress={clear} style={st.clear}><Feather name="trash-2" size={20} color={c.foreground} /></Press> : null}
            </View>
            <Text style={[st.s, { color: c.mutedForeground }]}>{settings.keepHistory ? 'Trip and sharing records stay on this device. Clear them anytime.' : 'History saving is off. New trips are not kept.'}</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={st.empty}>
            <View style={[st.emptyIc, { backgroundColor: c.card }]}><Feather name="map" size={26} color={c.mutedForeground} /></View>
            <Text style={[st.t, { color: c.foreground }]}>No trips yet</Text>
            <Text style={[st.s, { color: c.mutedForeground, textAlign: 'center' }]}>After a demo trip, you'll see what{'\n'}was shared and when it stopped.</Text>
            <Press testID="history-book" onPress={() => router.push('/destination')} style={[st.cta, { backgroundColor: c.primary }]}>
              <Text style={{ color: c.primaryForeground, fontFamily: F.s }}>Book a ride</Text>
            </Press>
          </View>
        }
        renderItem={({ item }) => <TripCard t={item} />}
      />
    </View>
  );
}

const st = StyleSheet.create({
  h1: { fontFamily: F.b, fontSize: 32, letterSpacing: -0.8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 16, padding: 16, gap: 12 },
  ic: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  t: { fontFamily: F.s, fontSize: 16 },
  s: { fontFamily: F.r, fontSize: 13, marginTop: 2, lineHeight: 19 },
  box: { borderRadius: 12, padding: 12, gap: 4 },
  bh: { fontFamily: F.s, fontSize: 13, marginBottom: 2 },
  bl: { fontFamily: F.r, fontSize: 12, lineHeight: 18 },
  ev: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  evDot: { width: 7, height: 7, borderRadius: 4 },
  evT: { fontFamily: F.r, fontSize: 13, flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 60 },
  emptyIc: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  cta: { marginTop: 12, paddingHorizontal: 22, height: 46, borderRadius: 99, alignItems: 'center', justifyContent: 'center' },
});
