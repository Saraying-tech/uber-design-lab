import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { isLive, SafetyPrefs, useApp, VEHICLES } from '@/context/AppContext';
import { PrefsForm } from '@/components/safety';
import { Btn, Card, DemoTag, F, Header, tap, useInsets } from '@/components/ui';

/** Safety Preferences. Pre-trip (before booking) or editing the live trip. */
export default function Preferences() {
  const c = useColors();
  const { bottom } = useInsets();
  const { trip, settings, contacts, vehicleId, book, updateTripPrefs, updateDefaultPrefs } = useApp();
  const editing = isLive(trip);
  const ended = !!trip && !editing;
  const [p, setP] = useState<SafetyPrefs>(editing && trip ? trip.prefs : settings.safety);
  const [remember, setRemember] = useState<boolean>(false);
  const v = VEHICLES.find((x) => x.id === vehicleId) ?? VEHICLES[0];
  const change = (x: Partial<SafetyPrefs>) => setP((o) => ({ ...o, ...x }));
  const invalid = p.contactPreauth && (p.preauthRecipients.length === 0 || p.preauthFields.length === 0);

  const submit = () => {
    tap('success');
    if (editing) { updateTripPrefs(p); router.back(); return; }
    if (remember) updateDefaultPrefs(p);
    book(p);
    router.replace('/trip');
  };

  return (
    <View style={[st.screen, { backgroundColor: c.background }]}>
      <Header title="Safety Preferences" sub={editing ? 'This trip only' : 'Before you ride'} />
      <ScrollView
        testID="preferences-scroll"
        style={st.scroll}
        contentContainerStyle={st.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
        alwaysBounceVertical
      >
        <DemoTag text="Research concept. Not an official Uber feature" />
        {ended ? (
          <Card tone="muted"><Text style={[st.body, { color: c.foreground }]}>This trip has ended. Its permissions are closed and cannot be changed or reopened.</Text></Card>
        ) : null}
        <Text style={[st.body, { color: c.mutedForeground }]}>You decide what the system may do. Monitoring, confirmations and contacting people are separate choices.</Text>
        <PrefsForm value={p} onChange={change} contacts={contacts} locked={ended} />
        {!editing && !ended ? (
          <Card style={{ gap: 0, paddingVertical: 4 }}>
            <View style={st.row}>
              <Text style={[st.body, { color: c.foreground, flex: 1 }]}>Use these as my defaults</Text>
              <Btn testID="pref-remember" size="md" label={remember ? 'On' : 'Off'} variant={remember ? 'primary' : 'secondary'} onPress={() => setRemember(!remember)} />
            </View>
          </Card>
        ) : null}
      </ScrollView>
      <View style={[st.footer, { backgroundColor: c.background, borderTopColor: c.border, paddingBottom: bottom + 12 }]}>
        {invalid ? <Text accessibilityLiveRegion="polite" style={[st.small, { color: c.warning }]}>Choose at least one contact and one detail, or turn preauthorization off.</Text> : null}
        {!ended ? (
          <Btn testID="pref-submit" label={editing ? 'Save for this trip' : `Confirm ${v.name} (simulated)`} disabled={invalid} onPress={submit} />
        ) : (
          <Btn testID="pref-back" label="Back" variant="secondary" onPress={() => router.back()} />
        )}
        <Text style={[st.small, { color: c.mutedForeground, textAlign: 'center' }]}>No real order, charge, contact or emergency call is ever made.</Text>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, overflow: 'hidden' },
  scroll: { flex: 1, minHeight: 0 },
  content: { padding: 20, paddingBottom: 28, gap: 20 },
  footer: { flexShrink: 0, paddingTop: 12, paddingHorizontal: 20, gap: 8, borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  body: { fontFamily: F.r, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: F.r, fontSize: 12, lineHeight: 17 },
});
