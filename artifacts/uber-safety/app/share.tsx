import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useApp, DURATION_LABELS, fmtTime, isLive, Duration, FIELD_LABELS, PURPOSES, ShareField } from '@/context/AppContext';
import { Avatar, Btn, Card, DemoTag, DecorativeIcon as Feather, F, Header, Pill, Press, Toggle, tap, useInsets } from '@/components/ui';

export default function Share() {
  const c = useColors();
  const { bottom } = useInsets();
  const { trip, contacts, settings, startSharing, stopSharing } = useApp();
  const [recipients, setRecipients] = useState<string[]>([]);
  const [purpose, setPurpose] = useState<string>(PURPOSES[0]);
  const [fields, setFields] = useState<ShareField[]>(settings.defaultFields);
  const [duration, setDuration] = useState<Duration>('trip');
  const [done, setDone] = useState<boolean>(false);

  const s = trip?.sharing;
  const active = !!s?.active;
  const tripLive = isLive(trip);
  const names = contacts.filter((p) => recipients.includes(p.id)).map((p) => p.name);
  const canStart = recipients.length > 0 && fields.length > 0 && tripLive;

  if (active && s && tripLive) {
    const who = contacts.filter((p) => s.config.recipients.includes(p.id));
    return (
      <View style={[st.screen, { backgroundColor: c.background }]}>
        <Header title="Trip sharing" sub="This trip only" />
        <ScrollView style={st.scroll} nestedScrollEnabled removeClippedSubviews={false} contentContainerStyle={{ padding: 20, paddingBottom: bottom + 24, gap: 18 }}>
          <Animated.View entering={FadeIn}>
            <Card>
              <Pill icon="radio" text={done ? 'Sharing started (simulated)' : 'Sharing now'} />
              <Text accessibilityRole="header" style={[st.h, { color: c.foreground }]}>{who.map((p) => p.name).join(', ') || 'Contacts'} can see:</Text>
              {s.config.fields.map((f) => (
                <View key={f} style={st.line}><Feather name="check" size={16} color={c.foreground} /><Text style={[st.p, { flex: 1, color: c.foreground }]}>{FIELD_LABELS[f].title}</Text></View>
              ))}
              <View style={[st.receipt, { borderTopColor: c.border }]}>
                <Text style={[st.small, { color: c.mutedForeground }]}>Purpose: {s.config.purpose}</Text>
                <Text style={[st.small, { color: c.mutedForeground }]}>Started {fmtTime(s.startedAt)} · {DURATION_LABELS[s.config.duration]}{s.expiresAt ? ` (stops at ${fmtTime(s.expiresAt)})` : ''}. Always stops when the trip ends.</Text>
              </View>
            </Card>
          </Animated.View>
          <Text style={[st.small, { color: c.mutedForeground }]}>No link or location is sent in this demo. In a real product, contacts would see no updates after sharing stops.</Text>
          <Btn testID="share-stop" label="Stop sharing now" icon="slash" onPress={() => { tap('medium'); stopSharing(); router.back(); }} />
          <Btn testID="share-back" label="Back to trip" variant="secondary" onPress={() => router.back()} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[st.screen, { backgroundColor: c.background }]}>
      <Header title="Share trip status" sub="Purpose, recipient, duration" />
      <ScrollView
        testID="share-options-scroll"
        style={st.scroll}
        nestedScrollEnabled
        removeClippedSubviews={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
        contentContainerStyle={{ padding: 20, paddingBottom: 24, gap: 24 }}
      >
        <DemoTag />
        {!tripLive ? <Text style={[st.p, { color: c.warning }]}>No active trip. Sharing can only start during a live trip and cannot be revived after it ends.</Text> : null}

        <View style={[st.roles, { borderColor: c.border }]}>
          <View style={st.roleRow}><Pill text="You decide" tone="dark" /><Text style={[st.small, { color: c.foreground, flex: 1 }]}>Whether to share, what, when it stops, and whether to ask for help</Text></View>
          <View style={st.roleRow}><Pill text="Contacts" tone="accent" /><Text style={[st.small, { color: c.foreground, flex: 1 }]}>See only what you allow. They cannot escalate or extend sharing for you</Text></View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[st.step, { color: c.foreground }]}>1  Who</Text>
          {contacts.length === 0 ? (
            <Press testID="share-add-contact" onPress={() => router.push({ pathname: '/person', params: { kind: 'contact' } })} style={[st.opt, { borderColor: c.border }]}>
              <Feather name="user-plus" size={18} color={c.foreground} /><Text style={[st.p, { color: c.foreground }]}>Add a trusted contact first</Text>
            </Press>
          ) : contacts.map((p) => {
            const on = recipients.includes(p.id);
            return (
              <Press key={p.id} testID={`share-recipient-${p.id}`} label={`${p.name}, ${p.relation ?? 'Contact'}, demo contact`} role="checkbox" state={{ checked: on }} onPress={() => setRecipients(on ? recipients.filter((x) => x !== p.id) : [...recipients, p.id])} style={[st.opt, { borderColor: on ? c.accent : c.border, backgroundColor: on ? c.accentSoft : 'transparent' }]}>
                <Avatar name={p.name} size={36} tone="accent" />
                <View style={{ flex: 1 }}><Text style={[st.t, { color: c.foreground }]}>{p.name}</Text><Text style={[st.small, { color: c.mutedForeground }]}>{p.relation} · demo contact</Text></View>
                <Feather name={on ? 'check-square' : 'square'} size={20} color={on ? c.accent : c.mutedForeground} />
              </Press>
            );
          })}
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[st.step, { color: c.foreground }]}>2  Why</Text>
          <View style={st.wrap}>
            {PURPOSES.map((p) => (
              <Press key={p} testID={`share-purpose-${p}`} label={p} state={{ selected: purpose === p }} onPress={() => setPurpose(p)} style={[st.chip, { backgroundColor: purpose === p ? c.primary : c.card }]}>
                <Text style={{ fontFamily: F.m, fontSize: 13, color: purpose === p ? c.primaryForeground : c.foreground }}>{p}</Text>
              </Press>
            ))}
          </View>
        </View>

        <View style={{ gap: 4 }}>
          <Text style={[st.step, { color: c.foreground }]}>3  What</Text>
          <Text style={[st.small, { color: c.mutedForeground }]}>Choose only what's needed. Phone numbers, payment and past trips are never shared.</Text>
          {(Object.keys(FIELD_LABELS) as ShareField[]).map((f) => (
            <View key={f} style={[st.fRow, { borderBottomColor: c.border }]}>
              <View style={{ flex: 1 }}><Text style={[st.t, { color: c.foreground }]}>{FIELD_LABELS[f].title}</Text><Text style={[st.small, { color: c.mutedForeground }]}>{FIELD_LABELS[f].desc}</Text></View>
              <Toggle testID={`share-field-${f}`} label={`Share ${FIELD_LABELS[f].title}`} value={fields.includes(f)} onChange={(v) => setFields(v ? [...fields, f] : fields.filter((x) => x !== f))} />
            </View>
          ))}
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[st.step, { color: c.foreground }]}>4  How long</Text>
          <View style={st.wrap}>
            {(Object.keys(DURATION_LABELS) as Duration[]).map((d) => (
              <Press key={d} testID={`share-duration-${d}`} label={DURATION_LABELS[d]} state={{ selected: duration === d }} onPress={() => setDuration(d)} style={[st.chip, { backgroundColor: duration === d ? c.primary : c.card }]}>
                <Text style={{ fontFamily: F.m, fontSize: 13, color: duration === d ? c.primaryForeground : c.foreground }}>{DURATION_LABELS[d]}</Text>
              </Press>
            ))}
          </View>
        </View>

        <View style={[st.summary, { backgroundColor: c.card }]}>
          <Text style={[st.small, { color: c.mutedForeground }]}>You agree that</Text>
          <Text style={[st.p, { color: c.foreground }]}>
            {names.length ? names.join(', ') : '(no contact selected)'} can see {fields.length ? fields.map((f) => FIELD_LABELS[f].title).join(', ') : '(nothing selected)'} {duration === 'trip' ? 'during this trip' : `for ${DURATION_LABELS[duration]} or until the trip ends`}, for "{purpose}". It stops automatically when the trip ends, and you can stop it anytime.
          </Text>
        </View>

      </ScrollView>
      <View testID="share-actions" style={[st.actions, { backgroundColor: c.background, borderTopColor: c.border, paddingBottom: bottom + 12 }]}>
        <Btn testID="share-consent" label="Agree and start sharing" variant="accent" disabled={!canStart}
          onPress={() => { tap('success'); startSharing({ recipients, fields, purpose, duration }); setDone(true); }} />
        <Btn testID="share-cancel" label="Not now" size="md" variant="ghost" onPress={() => router.back()} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  screen: { flex: 1, minHeight: 0 },
  scroll: { flex: 1, minHeight: 0 },
  actions: { flexShrink: 0, gap: 8, paddingHorizontal: 20, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  receipt: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, marginTop: 2, gap: 8 },
  h: { fontFamily: F.b, fontSize: 18 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  p: { fontFamily: F.r, fontSize: 15, lineHeight: 22 },
  t: { fontFamily: F.s, fontSize: 15 },
  small: { fontFamily: F.r, fontSize: 12, lineHeight: 18 },
  step: { fontFamily: F.b, fontSize: 17 },
  roles: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 12 },
  roleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1.5 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, minHeight: 44, justifyContent: 'center', borderRadius: 99 },
  fRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  summary: { borderRadius: 14, padding: 16, gap: 6 },
});
