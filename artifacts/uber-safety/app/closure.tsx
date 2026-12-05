import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Icon as Feather } from '@/components/Icon';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { FIELD_LABELS, fmtTime, isLive, useApp } from '@/context/AppContext';
import { Btn, Card, F, IconCircle, ListRow, Section, useInsets } from '@/components/ui';

/** Privacy Closure: truthful status of every permission after the trip. */
export default function Closure() {
  const c = useColors();
  const { top, bottom } = useInsets();
  const { trip, contacts, settings, dismissTrip } = useApp();
  const done = () => { dismissTrip(); router.replace('/'); };
  if (!trip || isLive(trip)) {
    return (
      <View style={[st.empty, { backgroundColor: c.background }]}>
        <Text style={[st.h, { color: c.foreground }]}>Nothing to close</Text>
        <Btn testID="closure-home" label="Back to Home" onPress={() => router.replace('/')} />
      </View>
    );
  }
  const s = trip.sharing;
  const names = (ids: string[]) => contacts.filter((p) => ids.includes(p.id)).map((p) => p.name).join(', ') || 'removed contact';
  const autoSent = trip.events.some((e) => e.kind === 'escalation' && e.text.startsWith('Preauthorized'));
  const ended = fmtTime(trip.endedAt ?? Date.now());

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ paddingTop: top + 24, paddingBottom: bottom + 24, paddingHorizontal: 20, gap: 20 }}>
      <Animated.View entering={FadeInDown} style={[st.hero, { backgroundColor: c.primary }]}>
        <View style={[st.badge, { backgroundColor: c.background }]}><Feather name="map-pin" size={22} color={c.foreground} /><View style={[st.slash, { backgroundColor: c.foreground }]} /></View>
        <Text style={[st.heroT, { color: c.primaryForeground }]}>Location Sharing Stopped</Text>
        <Text style={[st.heroS, { color: c.primaryForeground }]}>
          {s ? `Sharing with ${names(s.config.recipients)} ended at ${fmtTime(s.endedAt ?? trip.endedAt ?? Date.now())}. ${s.endReason ?? ''}.` : 'Your location was not shared on this trip, so nothing is being shared now.'}
        </Text>
      </Animated.View>

      <Section title="Permission status">
        <Card style={{ gap: 0, paddingVertical: 4 }}>
          <ListRow icon="radio" title="Trip sharing" sub={s ? `Stopped · was ${s.config.fields.map((f) => FIELD_LABELS[f].title).join(', ')} for "${s.config.purpose}"` : 'Never started · nothing shared'} right={<Feather name="slash" size={16} color={c.mutedForeground} />} />
          <ListRow divider icon="shield" title="Safety monitoring" sub={trip.prefs.monitoring ? `Ended at ${ended}` : 'Was off for this trip'} right={<Feather name="slash" size={16} color={c.mutedForeground} />} />
          <ListRow divider icon="users" title="Contact preauthorization" sub={trip.prefs.contactPreauth ? `Expired at ${ended}${autoSent ? ' · one simulated notice was recorded' : ' · never used'}` : 'Was off · no one was contacted automatically'} right={<Feather name="slash" size={16} color={c.mutedForeground} />} />
        </Card>
        <Text style={[st.small, { color: c.mutedForeground }]}>This trip cannot be reopened and nothing can be shared from it anymore.</Text>
      </Section>

      <Section title="What happens to trip data">
        <Card style={{ gap: 0, paddingVertical: 4 }}>
          <ListRow leading={<IconCircle icon="smartphone" size={36} />} title={settings.keepHistory ? 'Kept on this device in Activity' : 'Not kept after this screen'} sub={settings.keepHistory ? 'You can clear it anytime' : 'Saving history is off in Account'} />
          <ListRow divider icon="cloud-off" title="Nothing uploaded" sub="This prototype has no server, contacts or emergency link" />
        </Card>
      </Section>

      <View style={st.btns}>
        <Btn testID="closure-review" icon="sliders" label="Review authorizations" variant="secondary" style={st.grow} onPress={() => { dismissTrip(); router.replace('/account'); }} />
        <Btn testID="closure-done" label="Done" style={st.grow} onPress={done} />
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  h: { fontFamily: F.b, fontSize: 22 },
  hero: { borderRadius: 18, padding: 22, gap: 10, alignItems: 'flex-start' },
  badge: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  slash: { position: 'absolute', width: 30, height: 2.5, transform: [{ rotate: '-45deg' }] },
  heroT: { fontFamily: F.b, fontSize: 24, letterSpacing: -0.4 },
  heroS: { fontFamily: F.r, fontSize: 14, lineHeight: 20, opacity: 0.85 },
  small: { fontFamily: F.r, fontSize: 12, lineHeight: 17 },
  btns: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  grow: { flexGrow: 1, flexBasis: 150 },
});
