import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Icon as Feather } from '@/components/Icon';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useApp, PLACES, isLive, riderLabel } from '@/context/AppContext';
import { DemoTag, F, Press, useInsets } from '@/components/ui';

const SERVICES: { label: string; icon: keyof typeof Feather.glyphMap; tag?: string; go?: boolean }[] = [
  { label: 'Ride', icon: 'navigation', go: true },
  { label: 'Reserve', icon: 'calendar' },
  { label: 'For others', icon: 'users' },
  { label: 'Hourly', icon: 'clock' },
];

const PILLARS = [
  { k: '01', t: 'Discreet safety support', d: 'Small check-ins you can answer without confronting anyone' },
  { k: '02', t: 'Shared monitoring, clear authority', d: 'The system watches; you decide what it may do' },
  { k: '03', t: 'Graduated response', d: 'Monitoring, check-in, then conditional escalation. Silence is not danger' },
  { k: '04', t: 'Privacy-respecting support', d: 'Purpose, recipient and duration are always visible' },
];

export default function Home() {
  const c = useColors();
  const { top, bottom } = useInsets();
  const { rider, trip, setDestination } = useApp();
  const live = isLive(trip) ? trip : null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ paddingTop: top + 12, paddingBottom: bottom + 110, paddingHorizontal: 20, gap: 26 }}>
      <Animated.View entering={FadeInDown.duration(380)} style={{ gap: 10 }}>
        <View style={st.row}>
          <Text style={[st.brand, { color: c.foreground }]}>Uber</Text>
          <Text style={[st.brandSub, { color: c.mutedForeground }]}>Design Lab</Text>
        </View>
        <DemoTag text="Academic concept. Not affiliated with Uber. No real safety service" />
      </Animated.View>

      {live ? (
        <Animated.View entering={FadeInDown.delay(60)}>
          <Press testID="home-return-trip" onPress={() => router.push('/trip')} style={[st.live, { backgroundColor: c.primary }]}>
            <View style={[st.liveDot, { backgroundColor: c.success }]} />
            <View style={{ flex: 1 }}>
              <Text style={[st.liveT, { color: c.primaryForeground }]}>Trip in progress to {live.destination}</Text>
              <Text style={[st.liveS, { color: c.primaryForeground }]}>{live.sharing?.active ? `Sharing with ${live.sharing.config.recipients.length} contact(s)` : live.prefs.monitoring ? 'Safety monitoring on · not shared' : 'Not shared'}</Text>
            </View>
            <Feather name="chevron-right" size={20} color={c.primaryForeground} />
          </Press>
        </Animated.View>
      ) : null}

      <Animated.View entering={FadeInDown.delay(90).duration(380)} style={{ gap: 12 }}>
        <View style={[st.search, { backgroundColor: c.card }]}>
          <Press testID="home-where-to" label="Choose a destination" onPress={() => router.push('/destination')} style={st.searchAction} scale={0.985}>
            <Feather name="search" size={20} color={c.foreground} />
            <Text style={[st.searchT, { color: c.foreground }]}>Where to?</Text>
          </Press>
          <Press testID="home-rider-chip" onPress={() => router.push('/rider')} style={[st.chip, { backgroundColor: c.background }]}>
            <Feather name="user" size={14} color={c.foreground} />
            <Text style={[st.chipT, { color: c.foreground }]}>{riderLabel(rider)}</Text>
            <Feather name="chevron-down" size={14} color={c.foreground} />
          </Press>
        </View>
        {PLACES.slice(0, 2).map((p, i) => (
          <Press key={p.name} testID={`home-recent-${i}`} onPress={() => { setDestination(p.name); router.push('/vehicle'); }} style={[st.recent, { borderBottomColor: c.border }]}>
            <View style={[st.recentIc, { backgroundColor: c.secondary }]}><Feather name="clock" size={16} color={c.foreground} /></View>
            <View style={{ flex: 1 }}>
              <Text style={[st.recentT, { color: c.foreground }]}>{p.name}</Text>
              <Text style={[st.recentS, { color: c.mutedForeground }]}>{p.addr}</Text>
            </View>
          </Press>
        ))}
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(150).duration(380)} style={{ gap: 12 }}>
        <Text style={[st.h2, { color: c.foreground }]}>Suggestions</Text>
        <View style={st.grid}>
          {SERVICES.map((s, i) => (
            <Press key={s.label} testID={`service-${i}`} onPress={() => (s.label === 'For others' ? router.push('/rider') : router.push('/destination'))} style={[st.svc, { backgroundColor: c.card }]}>
                            <Feather name={s.icon} size={26} color={c.foreground} />
              <Text style={[st.svcT, { color: c.foreground }]}>{s.label}</Text>
            </Press>
          ))}
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(210).duration(380)} style={[st.card, { backgroundColor: c.card }]}>
        <Text style={[st.eyebrow, { color: c.mutedForeground }]}>RESEARCH FOR DESIGN</Text>
        <Text style={[st.cardH, { color: c.foreground }]}>A familiar ride,{'\n'}with quiet support you control.</Text>
        <View style={{ gap: 12, marginTop: 4 }}>
          {PILLARS.map((p) => (
            <View key={p.k} style={st.pillar}>
              <Text style={[st.pk, { color: c.foreground }]}>{p.k}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[st.pt, { color: c.foreground }]}>{p.t}</Text>
                <Text style={[st.pd, { color: c.mutedForeground }]}>{p.d}</Text>
              </View>
            </View>
          ))}
        </View>
        <Text style={[st.fine, { color: c.mutedForeground }]}>These are research-derived design implications, not validated safety measures or official Uber features. Every send, request or notice in this demo is simulated.</Text>
      </Animated.View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  brand: { fontFamily: F.b, fontSize: 34, letterSpacing: -1 },
  brandSub: { fontFamily: F.m, fontSize: 18 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 14 },
  liveDot: { width: 10, height: 10, borderRadius: 5 },
  liveT: { fontFamily: F.s, fontSize: 15 },
  liveS: { fontFamily: F.r, fontSize: 12, opacity: 0.7, marginTop: 2 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 58, borderRadius: 99, paddingLeft: 20, paddingRight: 8 },
  searchAction: { flex: 1, minWidth: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
  searchT: { flex: 1, fontFamily: F.s, fontSize: 18 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, height: 44, borderRadius: 99 },
  chipT: { fontFamily: F.s, fontSize: 13 },
  recent: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  recentIc: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  recentT: { fontFamily: F.s, fontSize: 15 },
  recentS: { fontFamily: F.r, fontSize: 13, marginTop: 2 },
  h2: { fontFamily: F.b, fontSize: 21, letterSpacing: -0.4 },
  grid: { flexDirection: 'row', gap: 10 },
  svc: { flex: 1, height: 96, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 10 },
  svcT: { fontFamily: F.m, fontSize: 12 },
  svcTag: { position: 'absolute', top: -8, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  svcTagT: { fontFamily: F.s, fontSize: 10 },
  card: { borderRadius: 18, padding: 20, gap: 10 },
  eyebrow: { fontFamily: F.s, fontSize: 11, letterSpacing: 1.2 },
  cardH: { fontFamily: F.b, fontSize: 22, lineHeight: 30, letterSpacing: -0.4 },
  pillar: { flexDirection: 'row', gap: 12 },
  pk: { fontFamily: F.b, fontSize: 13, width: 26, marginTop: 1 },
  pt: { fontFamily: F.s, fontSize: 15 },
  pd: { fontFamily: F.r, fontSize: 13, marginTop: 2, lineHeight: 18 },
  fine: { fontFamily: F.r, fontSize: 11, lineHeight: 16, marginTop: 6, opacity: 0.85 },
});
