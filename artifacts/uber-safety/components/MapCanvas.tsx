import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Icon as Feather } from '@/components/Icon';
import { useColors } from '@/hooks/useColors';
import { F } from '@/components/ui';

type Props = { height: number | `${number}%`; progress?: number; deviated?: boolean; label?: string; showRoute?: boolean };

const STREETS_H = [0.18, 0.36, 0.55, 0.74, 0.9];
const STREETS_V = [0.12, 0.34, 0.58, 0.8];
// route waypoints as fractions
const ROUTE = [[0.2, 0.86], [0.2, 0.55], [0.58, 0.55], [0.58, 0.18], [0.82, 0.18]];
const DETOUR = [[0.58, 0.55], [0.8, 0.55], [0.8, 0.36]];

function Seg({ a, b, color, w, dashed }: { a: number[]; b: number[]; color: string; w: number; dashed?: boolean }) {
  const horiz = a[1] === b[1];
  const left = `${Math.min(a[0], b[0]) * 100}%` as const;
  const top = `${Math.min(a[1], b[1]) * 100}%` as const;
  const size = `${Math.abs(horiz ? b[0] - a[0] : b[1] - a[1]) * 100}%` as const;
  return (
    <View style={{
      position: 'absolute', left, top, backgroundColor: dashed ? 'transparent' : color,
      borderColor: color, borderStyle: dashed ? 'dashed' : 'solid', borderWidth: dashed ? 2 : 0,
      width: horiz ? size : w, height: horiz ? w : size, marginLeft: horiz ? 0 : -w / 2, marginTop: horiz ? -w / 2 : 0, borderRadius: w,
    }} />
  );
}

export function MapCanvas({ height, progress = 0, deviated, label, showRoute = true }: Props) {
  const c = useColors();
  const pulse = useSharedValue(0);
  useEffect(() => { pulse.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1); }, [pulse]);
  const pulseS = useAnimatedStyle(() => ({ transform: [{ scale: 1 + pulse.value * 1.6 }], opacity: 1 - pulse.value }));

  // car position along route by progress
  const segs = ROUTE.length - 1;
  const p = Math.min(Math.max(progress, 0), 0.999) * segs;
  const i = Math.floor(p);
  const f = p - i;
  const car = [ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * f, ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * f];
  const carPos = deviated ? [0.8, 0.45] : car;

  return (
    <View style={{ height, backgroundColor: c.map, overflow: 'hidden' }}>
      <View style={[st.park, { backgroundColor: c.mapPark, left: '-4%', top: '60%' }]} />
      <View style={[st.water, { backgroundColor: c.mapWater }]} />
      {STREETS_H.map((y) => <View key={'h' + y} style={[st.h, { top: `${y * 100}%`, backgroundColor: c.mapStreet }]} />)}
      {STREETS_V.map((x) => <View key={'v' + x} style={[st.v, { left: `${x * 100}%`, backgroundColor: c.mapStreet }]} />)}
      <View style={[st.diag, { backgroundColor: c.mapStreet }]} />
      {showRoute && ROUTE.slice(0, -1).map((a, k) => <Seg key={k} a={a} b={ROUTE[k + 1]} color={c.primary} w={5} />)}
      {showRoute && deviated && DETOUR.slice(0, -1).map((a, k) => <Seg key={'d' + k} a={a} b={DETOUR[k + 1]} color={c.accent} w={4} dashed />)}
      {showRoute && (
        <>
          <View style={[st.pin, { left: `${ROUTE[0][0] * 100}%`, top: `${ROUTE[0][1] * 100}%`, backgroundColor: c.primary }]}><View style={[st.pinIn, { backgroundColor: c.background }]} /></View>
          <View style={[st.sq, { left: `${ROUTE[4][0] * 100}%`, top: `${ROUTE[4][1] * 100}%`, backgroundColor: c.primary }]}><View style={[st.sqIn, { backgroundColor: c.background }]} /></View>
          <View style={[st.car, { left: `${carPos[0] * 100}%`, top: `${carPos[1] * 100}%` }]}>
            <Animated.View style={[st.pulse, { backgroundColor: deviated ? c.accent : c.primary }, pulseS]} />
            <View style={[st.carDot, { backgroundColor: c.primary, borderColor: c.background }]}>
              <Feather name="navigation" size={11} color={c.primaryForeground} />
            </View>
          </View>
        </>
      )}
      {label ? (
        <View style={[st.label, { backgroundColor: c.background, left: `${ROUTE[0][0] * 100 + 4}%`, top: `${ROUTE[0][1] * 100 - 9}%` }]}>
          <Text style={{ fontFamily: F.s, fontSize: 13, color: c.foreground }}>{label}</Text>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  h: { position: 'absolute', left: 0, right: 0, height: 9 },
  v: { position: 'absolute', top: 0, bottom: 0, width: 9 },
  diag: { position: 'absolute', width: '160%', height: 11, left: '-30%', top: '40%', transform: [{ rotate: '-24deg' }] },
  park: { position: 'absolute', width: '30%', height: '26%', borderRadius: 24 },
  water: { position: 'absolute', right: '-10%', top: '-8%', width: '34%', height: '22%', borderRadius: 60 },
  pin: { position: 'absolute', width: 18, height: 18, borderRadius: 9, marginLeft: -9, marginTop: -9, alignItems: 'center', justifyContent: 'center' },
  pinIn: { width: 6, height: 6, borderRadius: 3 },
  sq: { position: 'absolute', width: 16, height: 16, marginLeft: -8, marginTop: -8, alignItems: 'center', justifyContent: 'center' },
  sqIn: { width: 6, height: 6 },
  car: { position: 'absolute', width: 0, height: 0, alignItems: 'center', justifyContent: 'center' },
  carDot: { position: 'absolute', width: 26, height: 26, borderRadius: 13, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  pulse: { position: 'absolute', width: 26, height: 26, borderRadius: 13 },
  label: { position: 'absolute', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 4 },
});
