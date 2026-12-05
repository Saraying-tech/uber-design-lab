import React, { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon as Feather } from '@/components/Icon';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useApp, PLACES, CURRENT_LOCATION, riderLabel } from '@/context/AppContext';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { F, Header, Press, useInsets } from '@/components/ui';

export default function Destination() {
  const c = useColors();
  const { bottom } = useInsets();
  const { origin, setOrigin, destination, setDestination, rider } = useApp();
  const [o, setO] = useState<string>(origin);
  const [d, setD] = useState<string>(destination);
  const [focus, setFocus] = useState<'o' | 'd'>('d');
  const dRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const q = (focus === 'o' ? o : d).trim();
  const list = PLACES.filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()) || p.addr.toLowerCase().includes(q.toLowerCase()));

  const go = (dest: string, org = o) => {
    if (!dest.trim() || !org.trim()) return;
    setOrigin(org.trim());
    setDestination(dest.trim());
    router.push('/vehicle');
  };
  const pick = (name: string) => {
    if (focus === 'o') { setO(name); setFocus('d'); dRef.current?.focus(); }
    else { setD(name); go(name); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Header title="Plan your ride" sub={`Rider: ${riderLabel(rider)}`} right={
        <Press testID="dest-rider" label="Choose rider" onPress={() => router.push('/rider')}><Feather name="user" size={22} color={c.foreground} /></Press>
      } />
      <KeyboardAwareScrollViewCompat keyboardShouldPersistTaps="handled" bottomOffset={20} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottom + 24, gap: 18 }}>
        <View style={[st.box, { backgroundColor: c.card }]}>
          <View style={st.rail}>
            <View style={[st.dot, { backgroundColor: c.foreground }]} />
            <View style={[st.line, { backgroundColor: c.mutedForeground }]} />
            <View style={[st.sq, { backgroundColor: c.foreground }]} />
          </View>
          <View style={{ flex: 1, gap: 8 }}>
            <TextInput testID="input-origin" value={o} onChangeText={setO} onFocus={() => setFocus('o')} placeholder="Pickup location" accessibilityLabel="Pickup location" placeholderTextColor={c.mutedForeground}
              style={[st.input, { backgroundColor: focus === 'o' ? c.background : c.secondary, color: c.foreground }]} returnKeyType="next" onSubmitEditing={() => dRef.current?.focus()} />
            <TextInput ref={dRef} testID="input-destination" value={d} onChangeText={setD} onFocus={() => setFocus('d')} autoFocus placeholder="Where to?" accessibilityLabel="Destination" placeholderTextColor={c.mutedForeground}
              style={[st.input, { backgroundColor: focus === 'd' ? c.background : c.secondary, color: c.foreground }]} returnKeyType="go" onSubmitEditing={() => go(d)} />
          </View>
          <Press testID="dest-swap" label="Swap pickup and destination" onPress={() => { setO(d); setD(o); }} style={st.swap}>
            <Feather name="repeat" size={18} color={c.foreground} style={{ transform: [{ rotate: '90deg' }] }} />
          </Press>
        </View>

        {focus === 'o' ? (
          <Press testID="dest-current" onPress={() => { setO(CURRENT_LOCATION); setFocus('d'); dRef.current?.focus(); }} style={st.item}>
            <View style={[st.ic, { backgroundColor: c.secondary }]}><Feather name="crosshair" size={16} color={c.foreground} /></View>
            <View style={{ flex: 1 }}>
              <Text style={[st.t, { color: c.foreground }]}>Use current location</Text>
              <Text style={[st.s, { color: c.mutedForeground }]}>Demo location. Device GPS is not read</Text>
            </View>
          </Press>
        ) : null}

        <View>
          {list.map((p, i) => (
            <Press key={p.name} testID={`place-${i}`} onPress={() => pick(p.name)} style={[st.item, { borderBottomColor: c.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
              <View style={[st.ic, { backgroundColor: c.secondary }]}><Feather name="map-pin" size={16} color={c.foreground} /></View>
              <View style={{ flex: 1 }}>
                <Text style={[st.t, { color: c.foreground }]}>{p.name}</Text>
                <Text style={[st.s, { color: c.mutedForeground }]}>{p.addr}</Text>
              </View>
            </Press>
          ))}
          {q && !list.length ? (
            <Press testID="place-custom" onPress={() => pick(q)} style={st.item}>
              <View style={[st.ic, { backgroundColor: c.secondary }]}><Feather name="plus" size={16} color={c.foreground} /></View>
              <View style={{ flex: 1 }}>
                <Text style={[st.t, { color: c.foreground }]}>Use "{q}"</Text>
                <Text style={[st.s, { color: c.mutedForeground }]}>Custom demo place</Text>
              </View>
            </Press>
          ) : null}
        </View>

        {d.trim() && o.trim() ? (
          <Press testID="dest-confirm" onPress={() => go(d)} style={[st.cta, { backgroundColor: c.primary }]}>
            <Text style={{ color: c.primaryForeground, fontFamily: F.s, fontSize: 16 }}>Confirm route</Text>
          </Press>
        ) : null}
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

const st = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 12 },
  rail: { alignItems: 'center', width: 14 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  line: { width: 1.5, height: 38, marginVertical: 4 },
  sq: { width: 9, height: 9 },
  input: { height: 46, borderRadius: 10, paddingHorizontal: 12, fontFamily: F.m, fontSize: 15 },
  swap: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  ic: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  t: { fontFamily: F.s, fontSize: 15 },
  s: { fontFamily: F.r, fontSize: 13, marginTop: 2 },
  cta: { height: 54, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
