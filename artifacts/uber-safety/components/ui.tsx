import React, { useState } from 'react';
import { AccessibilityProps, Platform, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon as FeatherIcon } from '@/components/Icon';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';

export const F = { r: 'Inter_400Regular', m: 'Inter_500Medium', s: 'Inter_600SemiBold', b: 'Inter_700Bold' };
export type IconName = keyof typeof FeatherIcon.glyphMap;
export type Tone = 'muted' | 'accent' | 'success' | 'warning' | 'danger' | 'dark';

export function useInsets() {
  const i = useSafeAreaInsets();
  const web = Platform.OS === 'web';
  return { top: web ? Math.max(i.top, 67) : i.top, bottom: web ? Math.max(i.bottom, 34) : i.bottom };
}

export function tap(kind: 'light' | 'medium' | 'success' = 'light') {
  if (Platform.OS === 'web') return;
  if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  else Haptics.impactAsync(kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function useTone(tone: Tone): [string, string] {
  const c = useColors();
  return {
    muted: [c.muted, c.mutedForeground], accent: [c.accentSoft, c.accentInk], success: [c.successSoft, c.success],
    warning: [c.warningSoft, c.warning], danger: [c.destructiveSoft, c.destructive], dark: [c.primary, c.primaryForeground],
  }[tone] as [string, string];
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function Feather(props: React.ComponentProps<typeof FeatherIcon>) {
  return <FeatherIcon {...props} accessible={false} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />;
}

export { Feather as DecorativeIcon };

/** Pressable with press feedback. Layout styles apply to the pressable itself, so flex works from the parent. */
export function Press({ children, onPress, style, disabled, testID, scale = 0.97, label, role = 'button', state, hint }: {
  children: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; disabled?: boolean; testID?: string; scale?: number; label?: string;
  role?: AccessibilityProps['accessibilityRole']; state?: AccessibilityProps['accessibilityState']; hint?: string;
}) {
  const c = useColors();
  const [focused, setFocused] = useState(false);
  const s = useSharedValue(1);
  const o = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }], opacity: o.value }));
  return (
    <AnimatedPressable
      testID={testID}
      accessible
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ ...state, disabled: !!disabled }}
      {...(Platform.OS === 'web' ? {
        'aria-checked': state?.checked,
        'aria-pressed': state?.selected,
        'aria-expanded': state?.expanded,
        'aria-busy': state?.busy,
        'aria-disabled': !!disabled,
      } : {})}
      disabled={disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPressIn={() => { s.value = withSpring(scale, { damping: 20, stiffness: 400 }); o.value = withTiming(0.85, { duration: 80 }); }}
      onPressOut={() => { s.value = withSpring(1, { damping: 14, stiffness: 300 }); o.value = withTiming(1, { duration: 140 }); }}
      onPress={() => { tap(); onPress?.(); }}
      style={[style, a, focused && { outlineStyle: 'solid', outlineWidth: 2, outlineOffset: 2, outlineColor: c.foreground }, disabled && st.disabled]}
    >
      {children}
    </AnimatedPressable>
  );
}

export function Btn({ label, onPress, variant = 'primary', icon, testID, disabled, style, size = 'lg' }: {
  label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'accent' | 'ghost' | 'danger' | 'outline';
  icon?: IconName; testID?: string; disabled?: boolean; style?: StyleProp<ViewStyle>; size?: 'lg' | 'md';
}) {
  const c = useColors();
  const bg = { primary: c.primary, secondary: c.secondary, accent: c.accent, ghost: 'transparent', danger: c.destructive, outline: 'transparent' }[variant];
  const fg = { primary: c.primaryForeground, secondary: c.foreground, accent: c.accentForeground, ghost: c.foreground, danger: c.destructiveForeground, outline: c.foreground }[variant];
  return (
    <Press testID={testID} label={label} onPress={onPress} disabled={disabled}
      style={[st.btn, size === 'md' && st.btnMd, { backgroundColor: bg }, variant === 'outline' && { borderWidth: 1, borderColor: c.border }, style]}>
      {icon ? <Feather name={icon} size={size === 'md' ? 16 : 18} color={fg} /> : null}
      <Text style={[st.btnT, size === 'md' && { fontSize: 14 }, { color: fg }]}>{label}</Text>
    </Press>
  );
}

export function IconBtn({ icon, onPress, testID, label, bg, color, size = 44 }: {
  icon: IconName; onPress: () => void; testID?: string; label: string; bg?: string; color?: string; size?: number;
}) {
  const c = useColors();
  return (
    <Press testID={testID} label={label} onPress={onPress} style={[st.iconBtn, { width: Math.max(44, size), height: Math.max(44, size), borderRadius: size / 2, backgroundColor: bg ?? 'transparent' }]}>
      <Feather name={icon} size={20} color={color ?? c.foreground} />
    </Press>
  );
}

export function Header({ title, onBack, right, sub, backIcon = 'arrow-left' }: { title: string; onBack?: () => void; right?: React.ReactNode; sub?: string; backIcon?: IconName }) {
  const c = useColors();
  const { top } = useInsets();
  return (
    <View style={[st.header, { paddingTop: top + 6, backgroundColor: c.background }]}>
      <IconBtn testID="header-back" label="Back" icon={backIcon} onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))} />
      <View style={st.hMid}>
        <Text accessibilityRole="header" style={[st.hT, { color: c.foreground }]}>{title}</Text>
        {sub ? <Text style={[st.hS, { color: c.mutedForeground }]}>{sub}</Text> : null}
      </View>
      <View style={st.hSide}>{right}</View>
    </View>
  );
}

export function DemoTag({ text = 'Concept prototype. Not a real service' }: { text?: string }) {
  const c = useColors();
  return (
    <View style={[st.tag, { backgroundColor: c.muted }]}>
      <Feather name="info" size={12} color={c.mutedForeground} />
      <Text style={[st.tagT, { color: c.mutedForeground }]}>{text}</Text>
    </View>
  );
}

export function Pill({ text, tone = 'muted', icon }: { text: string; tone?: Tone; icon?: IconName }) {
  const m = useTone(tone);
  return (
    <View style={[st.pill, { backgroundColor: m[0] }]}>
      {icon ? <Feather name={icon} size={12} color={m[1]} /> : null}
      <Text style={[st.pillT, { color: m[1] }]}>{text}</Text>
    </View>
  );
}

export function IconCircle({ icon, tone = 'muted', size = 40 }: { icon: IconName; tone?: Tone; size?: number }) {
  const m = useTone(tone);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: m[0], alignItems: 'center', justifyContent: 'center' }}>
      <Feather name={icon} size={Math.round(size * 0.45)} color={m[1]} />
    </View>
  );
}

export function initials(name: string) {
  if (name === 'Me') return 'Me';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function Avatar({ name, size = 44, tone = 'dark' }: { name: string; size?: number; tone?: 'dark' | 'accent' }) {
  const c = useColors();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: tone === 'dark' ? c.primary : c.secondary }}>
      <Text style={{ color: tone === 'dark' ? c.primaryForeground : c.foreground, fontFamily: F.s, fontSize: size * 0.34 }}>{initials(name)}</Text>
    </View>
  );
}

export function Section({ title, sub, children, style }: { title?: string; sub?: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <View style={[{ gap: 10 }, style]}>
      {title ? <Text accessibilityRole="header" style={[st.secT, { color: c.foreground }]}>{title}</Text> : null}
      {sub ? <Text style={[st.body, { color: c.mutedForeground }]}>{sub}</Text> : null}
      {children}
    </View>
  );
}

export function Card({ children, style, tone }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; tone?: Tone }) {
  const c = useColors();
  const m = useTone(tone ?? 'muted');
  return <View style={[st.card, { backgroundColor: tone ? m[0] : c.card }, style]}>{children}</View>;
}

/** Standard list row: leading icon, title/subtitle, trailing slot. */
export function ListRow({ icon, iconTone, title, sub, right, onPress, testID, divider, leading, checked, disabled }: {
  icon?: IconName; iconTone?: Tone; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; testID?: string; divider?: boolean; leading?: React.ReactNode;
  checked?: boolean; disabled?: boolean;
}) {
  const c = useColors();
  const inner = (
    <>
      {leading ?? (icon ? <IconCircle icon={icon} tone={iconTone} size={36} /> : null)}
      <View style={st.rowText}>
        <Text style={[st.rowT, { color: c.foreground }]}>{title}</Text>
        {sub ? <Text style={[st.small, { color: c.mutedForeground }]}>{sub}</Text> : null}
      </View>
      {right !== undefined ? right : onPress ? <Feather name="chevron-right" size={18} color={c.mutedForeground} /> : null}
    </>
  );
  const s = [st.row, divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }];
  return onPress || checked !== undefined ? <Press testID={testID} label={[title, sub].filter(Boolean).join('. ')} role={checked === undefined ? 'button' : 'checkbox'} state={{ checked }} disabled={disabled} onPress={onPress} style={s} scale={0.99}>{inner}</Press> : <View style={s}>{inner}</View>;
}

export function Toggle({ value, onChange, testID, label, disabled }: { value: boolean; onChange: (v: boolean) => void; testID?: string; label: string; disabled?: boolean }) {
  const c = useColors();
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(value ? 20 : 0, { damping: 16, stiffness: 260 }) }] }));
  return (
    <Press testID={testID} disabled={disabled} role="switch" label={label} state={{ checked: value }}
      onPress={() => onChange(!value)} style={st.tgTarget}>
      <View style={[st.tg, { backgroundColor: value ? c.primary : c.secondary }]}>
        <Animated.View style={[st.tgK, { backgroundColor: c.background }, a]} />
      </View>
    </Press>
  );
}

export function Check({ on, tone = 'dark' }: { on: boolean; tone?: 'dark' | 'accent' }) {
  const c = useColors();
  const col = tone === 'dark' ? c.primary : c.accent;
  return (
    <View style={[st.check, { borderColor: on ? col : c.border, backgroundColor: on ? col : 'transparent' }]}>
      {on ? <Feather name="check" size={14} color={c.primaryForeground} /> : null}
    </View>
  );
}

export function Chip({ label, on, onPress, testID, disabled }: { label: string; on: boolean; onPress: () => void; testID?: string; disabled?: boolean }) {
  const c = useColors();
  return (
    <Press testID={testID} label={label} state={{ selected: on }} disabled={disabled} onPress={onPress} style={[st.chip, { backgroundColor: on ? c.primary : c.card }]}>
      <Text style={[st.chipT, { color: on ? c.primaryForeground : c.foreground }]}>{label}</Text>
    </Press>
  );
}

export const st = StyleSheet.create({
  disabled: { opacity: 0.4 },
  btn: { minHeight: 52, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  btnMd: { minHeight: 44, borderRadius: 22, paddingHorizontal: 14 },
  btnT: { fontFamily: F.s, fontSize: 16, flexShrink: 1, textAlign: 'center' },
  iconBtn: { alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 8, gap: 4 },
  hMid: { flex: 1, minWidth: 0, alignItems: 'center' },
  hSide: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  hT: { fontFamily: F.s, fontSize: 17, textAlign: 'center' },
  hS: { fontFamily: F.r, fontSize: 12, marginTop: 1, textAlign: 'center' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, alignSelf: 'flex-start' },
  tagT: { fontFamily: F.m, fontSize: 11, flexShrink: 1 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 99, alignSelf: 'flex-start' },
  pillT: { fontFamily: F.s, fontSize: 11, flexShrink: 1 },
  secT: { fontFamily: F.b, fontSize: 19, letterSpacing: -0.3 },
  body: { fontFamily: F.r, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: F.r, fontSize: 13, lineHeight: 18, marginTop: 2 },
  card: { borderRadius: 14, padding: 14, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10 },
  rowText: { flex: 1, minWidth: 0 },
  rowT: { fontFamily: F.s, fontSize: 15 },
  tg: { width: 48, height: 28, borderRadius: 14, padding: 3, justifyContent: 'center' },
  tgTarget: { minWidth: 48, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  tgK: { width: 22, height: 22, borderRadius: 11 },
  check: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  chip: { paddingHorizontal: 14, paddingVertical: 10, minWidth: 44, minHeight: 44, borderRadius: 22, justifyContent: 'center' },
  chipT: { fontFamily: F.m, fontSize: 13 },
});
