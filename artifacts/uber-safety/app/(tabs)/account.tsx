import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useApp, FIELD_LABELS, ShareField, isLive } from '@/context/AppContext';
import { PrefsForm } from '@/components/safety';
import { StorageNotice } from '@/components/StorageNotice';
import { Btn, Avatar, DemoTag, DecorativeIcon as Feather, F, Pill, Press, Section, Toggle, useInsets } from '@/components/ui';

export default function Account() {
  const c = useColors();
  const { top, bottom } = useInsets();
  const { contacts, removeContact, settings, updateSettings, updateDefaultPrefs, trip } = useApp();
  const live = isLive(trip);
  const toggleField = (f: ShareField) => {
    const has = settings.defaultFields.includes(f);
    updateSettings({ defaultFields: has ? settings.defaultFields.filter((x) => x !== f) : [...settings.defaultFields, f] });
  };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ paddingTop: top + 12, paddingBottom: bottom + 110, paddingHorizontal: 20, gap: 28 }}>
      <View style={{ gap: 8 }}>
        <Text style={[st.h1, { color: c.foreground }]}>Account</Text>
        <DemoTag text="Demo settings. Local device storage only" />
        <StorageNotice />
      </View>

      <Section title="Trusted contacts">
        <Text style={[st.p, { color: c.mutedForeground }]}>Contacts can keep an eye on a trip only after you agree. They support you but cannot decide for you or start sharing.</Text>
        <View style={[st.card, { backgroundColor: c.card }]}>
          {contacts.map((p, i) => (
            <View key={p.id} style={[st.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }]}>
              <Avatar name={p.name} size={40} tone="accent" />
              <View style={{ flex: 1 }}>
                <Text style={[st.t, { color: c.foreground }]}>{p.name}</Text>
                <Text style={[st.s, { color: c.mutedForeground }]}>{p.relation} · {p.phone} · demo contact</Text>
              </View>
              <Press testID={`contact-remove-${p.id}`} label={`Remove ${p.name}`} onPress={() => removeContact(p.id)} style={st.icon}><Feather name="x" size={18} color={c.mutedForeground} /></Press>
            </View>
          ))}
          <Press testID="contact-add" onPress={() => router.push({ pathname: '/person', params: { kind: 'contact' } })} style={[st.row, { borderTopWidth: contacts.length ? StyleSheet.hairlineWidth : 0, borderTopColor: c.border }]}>
            <View style={[st.addIc, { backgroundColor: c.background }]}><Feather name="user-plus" size={18} color={c.foreground} /></View>
            <Text style={[st.t, { color: c.foreground }]}>Add trusted contact</Text>
          </Press>
        </View>
        <View style={[st.roles, { backgroundColor: c.accentSoft }]}>
          <View style={st.roleCol}><Pill text="You, the rider" tone="dark" /><Text style={[st.s, { color: c.foreground }]}>Decide whether to share, what, when it stops, and whether to escalate.</Text></View>
          <View style={st.roleCol}><Pill text="Contacts" tone="accent" /><Text style={[st.s, { color: c.foreground }]}>See only what you allow and receive your updates.</Text></View>
        </View>
      </Section>

      <Section title="Safety authorizations" sub="Defaults for new trips. Each trip shows them again before booking.">
        {live ? <Btn testID="account-trip-prefs" icon="sliders" label="Edit current trip's authorizations" variant="secondary" onPress={() => router.push('/preferences')} /> : null}
        <PrefsForm value={settings.safety} onChange={updateDefaultPrefs} contacts={contacts} />
      </Section>

      <Section title="Default sharing details">
        <Text style={[st.p, { color: c.mutedForeground }]}>Data minimization: only essentials are preselected. Adjust before each share.</Text>
        <View style={[st.card, { backgroundColor: c.card }]}>
          {(Object.keys(FIELD_LABELS) as ShareField[]).map((f, i) => (
            <View key={f} style={[st.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[st.t, { color: c.foreground }]}>{FIELD_LABELS[f].title}</Text>
                <Text style={[st.s, { color: c.mutedForeground }]}>{FIELD_LABELS[f].desc}</Text>
              </View>
              <Toggle testID={`default-field-${f}`} label={`Include ${FIELD_LABELS[f].title} by default`} value={settings.defaultFields.includes(f)} onChange={() => toggleField(f)} />
            </View>
          ))}
        </View>
      </Section>

      <Section title="Consent and history">
        <View style={[st.card, { backgroundColor: c.card }]}>
          <View style={st.row}>
            <View style={{ flex: 1 }}>
              <Text style={[st.t, { color: c.foreground }]}>Consent per trip</Text>
              <Text style={[st.s, { color: c.mutedForeground }]}>Always on. Consent applies to one trip and never carries over.</Text>
            </View>
            <Feather name="lock" size={18} color={c.mutedForeground} />
          </View>
          {[
                        { k: 'keepHistory' as const, t: 'Keep trip history on this device', d: 'When off, new trips are discarded after closure' },
          ].map((o) => (
            <View key={o.k} style={[st.row, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[st.t, { color: c.foreground }]}>{o.t}</Text>
                <Text style={[st.s, { color: c.mutedForeground }]}>{o.d}</Text>
              </View>
              <Toggle testID={`setting-${o.k}`} label={o.t} value={settings[o.k]} onChange={(v) => updateSettings({ [o.k]: v })} />
            </View>
          ))}
        </View>
      </Section>

      <View style={[st.notice, { borderColor: c.border }]}>
        <Feather name="info" size={16} color={c.mutedForeground} />
        <Text style={[st.s, { color: c.mutedForeground, flex: 1 }]}>Academic research prototype. Not affiliated with Uber Technologies, not validated, and provides no real safety protection. In an emergency, call your local emergency number.</Text>
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  h1: { fontFamily: F.b, fontSize: 32, letterSpacing: -0.8 },
  p: { fontFamily: F.r, fontSize: 14, lineHeight: 21 },
  card: { borderRadius: 16, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  t: { fontFamily: F.s, fontSize: 15 },
  s: { fontFamily: F.r, fontSize: 12, marginTop: 2, lineHeight: 18 },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  addIc: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  roles: { flexDirection: 'row', gap: 14, borderRadius: 16, padding: 14 },
  roleCol: { flex: 1, gap: 8 },
  notice: { flexDirection: 'row', gap: 10, borderWidth: 1, borderRadius: 14, padding: 14 },
});
