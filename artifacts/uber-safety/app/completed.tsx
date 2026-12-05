import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { isLive, useApp } from '@/context/AppContext';
import { Btn, Card, F, IconCircle, ListRow, useInsets } from '@/components/ui';

/** Trip Completed: receipt plus a safety recap. Leads to Privacy Closure. */
export default function Completed() {
  const c = useColors();
  const { top, bottom } = useInsets();
  const { trip } = useApp();
  if (!trip || isLive(trip)) {
    return (
      <View style={[st.empty, { backgroundColor: c.background }]}>
        <Text style={[st.h, { color: c.foreground }]}>No finished trip</Text>
        <Btn testID="completed-home" label="Back to Home" onPress={() => router.replace('/')} />
      </View>
    );
  }
  const done = trip.phase === 'completed';
  const m = trip.monitor;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ paddingTop: top + 24, paddingBottom: bottom + 24, paddingHorizontal: 20, gap: 18 }}>
      <Animated.View entering={FadeInDown} style={st.hero}>
        <IconCircle icon={done ? 'check' : 'x'} tone={done ? 'success' : 'muted'} size={64} />
        <Text style={[st.h, { color: c.foreground }]}>{done ? `You've arrived at ${trip.destination}` : 'Trip cancelled'}</Text>
        <Text style={[st.body, { color: c.mutedForeground }]}>{trip.vehicle.name} · ${trip.vehicle.price.toFixed(2)} (simulated, not charged)</Text>
      </Animated.View>
      <Card style={{ gap: 0, paddingVertical: 4 }}>
        <ListRow icon="map-pin" title={trip.origin} sub="Pickup" />
        <ListRow divider icon="flag" title={trip.destination} sub="Destination" />
        <ListRow divider icon="user" title={`${trip.driver.name} · ${trip.driver.plate}`} sub="Demo driver" />
      </Card>
      <Card style={{ gap: 0, paddingVertical: 4 }}>
        <ListRow icon="shield" title="Safety recap" sub={trip.prefs.monitoring ? `${m.checkIns} check-in${m.checkIns === 1 ? '' : 's'} shown` : 'Monitoring was off'} />
        <ListRow divider icon="life-buoy" title="Escalation" sub={trip.events.some((e) => e.kind === 'escalation') ? 'Simulated support or notice occurred. Nothing real was sent' : 'None'} />
      </Card>
      <Btn testID="completed-next" icon="lock" label="Continue to Privacy Closure" onPress={() => router.replace('/closure')} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  hero: { alignItems: 'center', gap: 10, paddingVertical: 8 },
  h: { fontFamily: F.b, fontSize: 24, textAlign: 'center', letterSpacing: -0.4 },
  body: { fontFamily: F.r, fontSize: 14, textAlign: 'center' },
});
