import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Icon as Feather } from '@/components/Icon';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useApp, VEHICLES, riderLabel } from '@/context/AppContext';
import { MapCanvas } from '@/components/MapCanvas';
import { Btn, F, Press, tap, useInsets } from '@/components/ui';

export default function Vehicle() {
  const c = useColors();
  const { top, bottom } = useInsets();
  const { origin, destination, vehicleId, setVehicleId, rider } = useApp();
  const v = VEHICLES.find((x) => x.id === vehicleId) ?? VEHICLES[0];
  const next = () => { tap(); router.push('/preferences'); };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View>
        <MapCanvas height={260} label={origin.split(',').pop()?.trim()} />
        <Press testID="vehicle-back" label="Back" onPress={() => router.back()} style={[st.back, { top: top + 6, backgroundColor: c.background }]}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </Press>
      </View>
      <View style={[st.sheet, { backgroundColor: c.background }]}>
        <View style={[st.grab, { backgroundColor: c.border }]} />
        <Press testID="vehicle-edit-route" onPress={() => router.back()} style={[st.route, { backgroundColor: c.card }]}>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={[st.rs, { color: c.mutedForeground }]}>{origin}</Text>
            <Text numberOfLines={1} style={[st.rt, { color: c.foreground }]}>{destination}</Text>
          </View>
          <Feather name="edit-2" size={16} color={c.foreground} />
        </Press>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8, gap: 6 }}>
          <Text style={[st.h, { color: c.foreground }]}>Choose a ride</Text>
          {VEHICLES.map((x, i) => {
            const sel = x.id === vehicleId;
            return (
              <Animated.View key={x.id} entering={FadeInDown.delay(i * 60)}>
                <Press testID={`vehicle-${x.id}`} onPress={() => setVehicleId(x.id)} style={[st.opt, { borderColor: sel ? c.foreground : 'transparent', backgroundColor: sel ? c.card : 'transparent' }]}>
                  <View style={[st.car, { backgroundColor: c.secondary }]}><Feather name="truck" size={22} color={c.foreground} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={[st.vn, { color: c.foreground }]}>{x.name} <Text style={[st.seat, { color: c.mutedForeground }]}> {x.seats} seats</Text></Text>
                    <Text style={[st.vd, { color: c.mutedForeground }]}>{x.eta} min away · {x.desc}</Text>
                  </View>
                  <Text style={[st.price, { color: c.foreground }]}>${x.price.toFixed(2)}</Text>
                </Press>
              </Animated.View>
            );
          })}
        </ScrollView>
        <View style={[st.foot, { paddingBottom: bottom + 12, borderTopColor: c.border }]}>
          <Press testID="vehicle-rider" onPress={() => router.push('/rider')} style={st.riderRow}>
            <Feather name="user" size={16} color={c.foreground} />
            <Text style={[st.rider, { color: c.foreground }]}>Rider: {riderLabel(rider)}</Text>
            <Feather name="chevron-right" size={16} color={c.mutedForeground} />
          </Press>
          <Btn testID="vehicle-confirm" label={`Choose ${v.name}`} icon="arrow-right" onPress={next} />
          <Text style={[st.fine, { color: c.mutedForeground }]}>Next: Safety Preferences. No real order or charge</Text>
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  back: { position: 'absolute', left: 16, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  sheet: { flex: 1, marginTop: -18, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 8 },
  grab: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  route: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, padding: 12, borderRadius: 12 },
  rs: { fontFamily: F.r, fontSize: 12 },
  rt: { fontFamily: F.s, fontSize: 15, marginTop: 2 },
  h: { fontFamily: F.b, fontSize: 18, marginVertical: 6, textAlign: 'center' },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 2 },
  car: { width: 56, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  vn: { fontFamily: F.b, fontSize: 17 },
  seat: { fontFamily: F.r, fontSize: 12 },
  vd: { fontFamily: F.r, fontSize: 12, marginTop: 2 },
  price: { fontFamily: F.s, fontSize: 16 },
  foot: { paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: StyleSheet.hairlineWidth },
  riderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
  rider: { fontFamily: F.s, fontSize: 14, flex: 1 },
  fine: { fontFamily: F.r, fontSize: 11, textAlign: 'center' },
});
