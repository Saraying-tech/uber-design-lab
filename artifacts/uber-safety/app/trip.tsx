import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Icon as Feather } from '@/components/Icon';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { FIELD_LABELS, Scenario, fmtTime, isLive, stageOf, useApp } from '@/context/AppContext';
import { MapCanvas } from '@/components/MapCanvas';
import { CheckInCard, DemoPanel, MonitoringBar, PolicyPanel } from '@/components/safety';
import { Avatar, Btn, F, IconBtn, Press, tap, useInsets } from '@/components/ui';

export default function TripScreen() {
  const c = useColors();
  const { top, bottom } = useInsets();
  const { trip, startTrip, cancelTrip, runScenario, stopSharing } = useApp();
  const [progress, setProgress] = useState<number>(0);
  const startRef = useRef(startTrip); startRef.current = startTrip;
  const phase = trip?.phase;
  const stage = trip ? stageOf(trip) : 'ended';
  const paused = stage === 'alerting' || stage === 'escalation';

  useEffect(() => {
    if (phase !== 'searching') return;
    const t = setTimeout(() => { tap('success'); startRef.current(); }, 2200);
    return () => clearTimeout(t);
  }, [phase]);
  useEffect(() => {
    if (phase !== 'onTrip' || paused) return;
    const t = setInterval(() => setProgress((p) => Math.min(p + 0.02, 0.96)), 700);
    return () => clearInterval(t);
  }, [phase, paused]);
  useEffect(() => {
    if (phase === 'completed' || phase === 'cancelled') router.replace('/completed');
  }, [phase]);

  if (!trip || !isLive(trip)) {
    return (
      <View style={[st.empty, { backgroundColor: c.background }]}>
        <Feather name="map" size={32} color={c.mutedForeground} />
        <Text style={[st.h, { color: c.foreground }]}>No active trip</Text>
        <Btn testID="trip-empty-home" label="Back to Home" onPress={() => router.replace('/')} />
      </View>
    );
  }

  const s = trip.sharing;
  const minsLeft = Math.max(1, Math.round((1 - progress) * 18));
  const scenario = (x: Scenario) => { tap('medium'); runScenario(x); };
  const title = phase === 'searching' ? 'Finding your driver' : phase === 'pickup' ? `Pickup in ${trip.vehicle.eta} min` : `${minsLeft} min to ${trip.destination}`;

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View>
        <MapCanvas height={280} progress={phase === 'onTrip' ? progress : 0} deviated={paused} label={phase !== 'onTrip' ? 'Pickup' : undefined} />
        <View style={[st.fabs, { top: top + 6 }]}>
          <IconBtn testID="trip-home" label="Minimize trip" icon="chevron-down" bg={c.background} onPress={() => router.navigate('/')} />
          <View style={st.fabCol}>
            <IconBtn testID="trip-safety" label="Safety toolkit" icon="shield" bg={c.background} onPress={() => router.push('/support')} />
            <IconBtn testID="trip-share" label="Share trip" icon="share-2" bg={s?.active ? c.accent : c.background} color={s?.active ? c.accentForeground : c.foreground} onPress={() => router.push('/share')} />
          </View>
        </View>
      </View>

      <View style={[st.sheet, { backgroundColor: c.background }]}>
        <View style={[st.grab, { backgroundColor: c.border }]} />
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottom + 24, gap: 12 }}>
          <Animated.Text key={phase} entering={FadeIn} style={[st.h, { color: c.foreground }]}>{title}</Animated.Text>
          {phase === 'searching' ? <View style={[st.bar, { backgroundColor: c.secondary }]}><Animated.View entering={FadeIn.duration(2000)} style={[st.barIn, { backgroundColor: c.foreground }]} /></View> : null}

          <CheckInCard trip={trip} />
          <MonitoringBar trip={trip} onPress={() => router.push('/monitoring')} />

          {phase !== 'searching' ? (
            <View style={[st.driver, { borderColor: c.border }]}>
              <View style={st.row}>
                <Avatar name={trip.driver.name} size={52} />
                <View style={{ flex: 1 }}>
                  <Text style={[st.plate, { color: c.foreground }]}>{trip.driver.plate}</Text>
                  <Text style={[st.sub, { color: c.mutedForeground }]}>{trip.driver.car}</Text>
                  <Text style={[st.sub, { color: c.foreground }]}>{trip.driver.name} · {trip.driver.rating} · demo driver</Text>
                </View>
              </View>
              <View style={st.row}>
                <Press testID="trip-chat" label="Message driver" onPress={() => router.push('/chat')} style={[st.msg, { backgroundColor: c.card }]}>
                  <Text style={[st.sub, { color: c.mutedForeground }]}>Send a message</Text>
                </Press>
                <IconBtn testID="trip-chat-icon" label="Open chat" icon="message-circle" bg={c.card} onPress={() => router.push('/chat')} />
              </View>
            </View>
          ) : null}

          <Press testID="trip-share-card" label="Trip sharing" onPress={() => router.push('/share')} style={[st.share, { backgroundColor: s?.active ? c.accentSoft : c.card }]} scale={0.99}>
            <Feather name={s?.active ? 'radio' : 'eye-off'} size={18} color={s?.active ? c.accent : c.mutedForeground} />
            <View style={{ flex: 1 }}>
              <Text style={[st.t, { color: c.foreground }]}>{s?.active ? 'Sharing trip status' : 'Only you can see this trip'}</Text>
              <Text style={[st.sub, { color: c.mutedForeground }]}>
                {s?.active ? s.config.fields.map((f) => FIELD_LABELS[f].title).join(', ') + (s.expiresAt ? ` · ends ${fmtTime(s.expiresAt)}` : ' · ends with trip') : 'Choose who, what and how long before sharing'}
              </Text>
            </View>
            {s?.active ? <Btn testID="trip-stop-share" size="md" label="Stop" variant="secondary" onPress={() => { tap('medium'); stopSharing(); }} /> : <Feather name="chevron-right" size={18} color={c.mutedForeground} />}
          </Press>

          {trip.rider.id !== 'me' ? (
            <View style={[st.share, { backgroundColor: c.card }]}>
              <Feather name="user" size={18} color={c.foreground} />
              <Text style={[st.sub, { color: c.foreground, flex: 1 }]}>Booked for {trip.rider.name}. No text is sent in this demo.</Text>
            </View>
          ) : null}

          {trip.monitor.anomaly ? <PolicyPanel trip={trip} /> : null}
          <DemoPanel trip={trip} onScenario={scenario} onCancel={cancelTrip} />
        </ScrollView>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  fabs: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  fabCol: { gap: 10 },
  sheet: { flex: 1, marginTop: -18, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 8 },
  grab: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  h: { fontFamily: F.b, fontSize: 21, textAlign: 'center', letterSpacing: -0.3 },
  bar: { height: 4, borderRadius: 2, overflow: 'hidden' },
  barIn: { height: 4, width: '70%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  driver: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 12 },
  plate: { fontFamily: F.b, fontSize: 18 },
  sub: { fontFamily: F.r, fontSize: 13, marginTop: 2, lineHeight: 18 },
  msg: { flex: 1, minHeight: 44, borderRadius: 22, justifyContent: 'center', paddingHorizontal: 16 },
  share: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14 },
  t: { fontFamily: F.s, fontSize: 15 },
});
