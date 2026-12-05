import React, { useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { RELATIONS, useApp } from '@/context/AppContext';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { Btn, DemoTag, F, Header, Press, tap, useInsets } from '@/components/ui';

const RELS = RELATIONS;

export default function PersonForm() {
  const c = useColors();
  const { bottom } = useInsets();
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  const isRider = kind !== 'contact';
  const { addRider, addContact } = useApp();
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [rel, setRel] = useState<string>(RELS[1]);
  const [err, setErr] = useState<string>('');
  const nameInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const phoneInput = useRef<React.ComponentRef<typeof TextInput>>(null);
  const { fontScale } = useWindowDimensions();
  const inputSize = { minHeight: Math.max(52, 24 * fontScale + 28) };
  const invalid = (message: string, input: React.RefObject<React.ComponentRef<typeof TextInput> | null>) => {
    setErr(message);
    input.current?.focus();
    if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(message);
  };

  const save = () => {
    if (!name.trim()) return invalid('Enter a name', nameInput);
    if (phone.replace(/\D/g, '').length < 6) return invalid('Enter at least 6 digits (demo)', phoneInput);
    const p = { name: name.trim(), phone: phone.trim(), relation: rel };
    if (isRider) addRider(p); else addContact(p);
    tap('success');
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Header title={isRider ? 'Add rider' : 'Add trusted contact'} />
      <KeyboardAwareScrollViewCompat keyboardShouldPersistTaps="handled" bottomOffset={24} contentContainerStyle={{ padding: 20, paddingBottom: bottom + 24, gap: 18 }}>
        <DemoTag text="Demo contact. Your address book is not read and no text is sent" />
        <View style={{ gap: 8 }}>
          <Text style={[st.l, { color: c.foreground }]}>Name</Text>
          <TextInput ref={nameInput} testID="person-name" accessibilityLabel="Name, required" returnKeyType="next" onSubmitEditing={() => phoneInput.current?.focus()} submitBehavior="submit" value={name} onChangeText={(t) => { setName(t); setErr(''); }} placeholder="e.g. Maya Chen" placeholderTextColor={c.mutedForeground} style={[st.in, inputSize, { backgroundColor: c.card, color: c.foreground }]} />
        </View>
        <View style={{ gap: 8 }}>
          <Text style={[st.l, { color: c.foreground }]}>Phone</Text>
          <TextInput ref={phoneInput} testID="person-phone" accessibilityLabel="Phone, required" accessibilityHint="Enter at least 6 digits for this demo contact" value={phone} onChangeText={(t) => { setPhone(t); setErr(''); }} keyboardType="phone-pad" placeholder="+1" placeholderTextColor={c.mutedForeground} style={[st.in, inputSize, { backgroundColor: c.card, color: c.foreground }]} />
        </View>
        <View style={{ gap: 8 }}>
          <Text style={[st.l, { color: c.foreground }]}>Relationship</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {RELS.map((r) => (
              <Press key={r} testID={`person-rel-${r}`} label={r} state={{ selected: rel === r }} onPress={() => setRel(r)} style={[st.chip, { backgroundColor: rel === r ? c.primary : c.card }]}>
                <Text style={{ fontFamily: F.s, fontSize: 14, color: rel === r ? c.primaryForeground : c.foreground }}>{r}</Text>
              </Press>
            ))}
          </View>
        </View>
        {!isRider ? <Text style={[st.p, { color: c.mutedForeground }]}>Adding a contact shares nothing. Each trip still needs your separate consent.</Text> : null}
        {err ? <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={[st.p, { color: c.destructive }]}>{err}</Text> : null}
        <Btn testID="person-save" label="Save" onPress={save} />
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

const st = StyleSheet.create({
  l: { fontFamily: F.s, fontSize: 14 },
  in: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontFamily: F.m, fontSize: 16 },
  chip: { paddingHorizontal: 16, paddingVertical: 10, minHeight: 44, borderRadius: 99, justifyContent: 'center' },
  p: { fontFamily: F.r, fontSize: 13, lineHeight: 19 },
});
