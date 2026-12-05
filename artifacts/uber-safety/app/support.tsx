import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { Icon as Feather } from '@/components/Icon';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { isLive, useApp } from '@/context/AppContext';
import { Btn, F, Press, tap, useInsets } from '@/components/ui';

type Opt = { id: string; icon: keyof typeof Feather.glyphMap; t: string; d: string; needsShare?: boolean; log: string };
const OPTS: Opt[] = [
  { id: 'ok', icon: 'check-circle', t: "Quietly send I'm OK", d: 'Tell contacts you are fine', needsShare: true, log: "Quiet I'm OK sent (simulated)" },
  { id: 'call', icon: 'phone-incoming', t: 'Ask a contact to call me', d: 'A natural reason for a call, no explanation', needsShare: true, log: 'Call-me request (simulated)' },
  { id: 'watch', icon: 'eye', t: 'Ask contacts to keep an eye out', d: 'A gentle heads-up, not an alarm', needsShare: true, log: 'Keep-an-eye request (simulated)' },
  { id: 'self', icon: 'bookmark', t: 'Just note it for myself', d: 'Mark this moment. No one is notified', log: 'Private note saved (this device only)' },
];

export default function Support() {
  const c = useColors();
  const { top, bottom } = useInsets();
  const { trip, logQuiet, requestHelp, checkSharing } = useApp();
  const [confirmHelp, setConfirmHelp] = useState<boolean>(false);
  const [sent, setSent] = useState<string>('');
  const sharing = !!trip?.sharing?.active;
  const live = isLive(trip);

  const pick = (o: Opt) => {
    if (!live) return;
    if (o.needsShare && !checkSharing()) { router.replace('/share'); return; }
    tap('success');
    logQuiet(o.log);
    setSent(o.id === 'self' ? 'Saved on this device. No one was notified.' : 'Simulated: shown as sent to contacts. No message actually left this device.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={{ paddingTop: top + 16, paddingHorizontal: 20, paddingBottom: bottom + 24, gap: 18 }}>
        <View style={st.top}>
          <Text style={[st.h, { color: c.foreground }]}>Safety toolkit</Text>
          <Press testID="support-close" label="Close" onPress={() => router.back()} style={st.x}><Feather name="x" size={24} color={c.foreground} /></Press>
        </View>
        <View style={[st.quiet, { backgroundColor: c.card }]}>
          <Feather name="volume-x" size={16} color={c.mutedForeground} />
          <Text style={[st.s, { color: c.mutedForeground, flex: 1 }]}>Silent: no sound, and your driver gets no notification. The title stays neutral.</Text>
        </View>

        {sent ? (
          <Animated.View entering={FadeInDown} exiting={FadeOut} style={[st.ack, { backgroundColor: c.accentSoft }]}>
            <Feather name="check" size={18} color={c.accentInk} />
            <Text style={[st.s, { color: c.accentInk, flex: 1 }]}>{sent}</Text>
          </Animated.View>
        ) : null}

        {!live ? <Text style={[st.s, { color: c.warning }]}>No active trip. These tools are unavailable.</Text> : null}

        <View style={{ gap: 10 }}>
          {OPTS.map((o, i) => (
            <Animated.View key={o.id} entering={FadeInDown.delay(i * 50)}>
              <Press testID={`support-${o.id}`} onPress={() => pick(o)} disabled={!live} style={[st.opt, { backgroundColor: c.card }]}>
                <Feather name={o.icon} size={20} color={c.foreground} />
                <View style={{ flex: 1 }}>
                  <Text style={[st.t, { color: c.foreground }]}>{o.t}</Text>
                  <Text style={[st.s, { color: c.mutedForeground }]}>{o.needsShare && !sharing ? 'Share this trip with a contact first' : o.d}</Text>
                </View>
                <Feather name="chevron-right" size={18} color={c.mutedForeground} />
              </Press>
            </Animated.View>
          ))}
        </View>

        {confirmHelp ? (
          <View style={[st.esc, { borderColor: c.destructive, flexDirection: 'column', alignItems: 'stretch' }]}>
            <Text style={[st.t, { color: c.foreground }]}>Request simulated support?</Text>
            <Text style={[st.s, { color: c.mutedForeground }]}>This is your own request, separate from any automatic rule. No real call or message is made.</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Btn testID="support-help-cancel" size="md" label="Cancel" variant="secondary" style={{ flexGrow: 1, flexBasis: 120 }} onPress={() => setConfirmHelp(false)} />
              <Btn testID="support-help-confirm" size="md" label="Request support" variant="danger" style={{ flexGrow: 1, flexBasis: 120 }} onPress={() => { tap('medium'); requestHelp(); router.back(); }} />
            </View>
          </View>
        ) : (
          <Press testID="support-escalate" label="Need Help" disabled={!live} onPress={() => setConfirmHelp(true)} style={[st.esc, { borderColor: c.destructive }]}>
            <Feather name="life-buoy" size={18} color={c.destructive} />
            <View style={{ flex: 1 }}>
              <Text style={[st.t, { color: c.destructive }]}>Need Help</Text>
              <Text style={[st.s, { color: c.mutedForeground }]}>You confirm first. Nothing is called or sent automatically</Text>
            </View>
          </Press>
        )}

        <Btn testID="support-return" label="Back to trip" icon="arrow-left" onPress={() => router.back()} />
        <Text style={[st.s, { color: c.mutedForeground, textAlign: 'center' }]}>Concept prototype. Cannot reach real contacts or emergency services</Text>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center' },
  h: { flex: 1, fontFamily: F.b, fontSize: 26, letterSpacing: -0.5 },
  x: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  quiet: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 12, alignItems: 'center' },
  ack: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, alignItems: 'center' },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 14 },
  t: { fontFamily: F.s, fontSize: 15 },
  s: { fontFamily: F.r, fontSize: 12, lineHeight: 18, marginTop: 2 },
  esc: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 14, borderWidth: 1.5 },
});
