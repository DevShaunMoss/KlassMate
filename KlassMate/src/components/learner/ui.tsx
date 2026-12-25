import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View, type StyleProp, type ViewStyle, useWindowDimensions } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from './icon';
import { useTheme } from '@/hooks/use-theme';

export function Brand({ large = false }: { large?: boolean }) {
  return <View accessibilityLabel="KlassMate" style={[ui.line, { gap: 7 }]}>
    <View style={{ width: large ? 39 : 30, height: large ? 33 : 25, overflow: 'hidden', borderRadius: 3 }}>
      <Image accessible={false} source={require('@/assets/images/klassmate-wordmark.png')} style={{ position: 'absolute', width: large ? 89.44 : 67.5, height: large ? 53 : 40, left: large ? -26.5 : -20, top: large ? -3.7 : -2.8 }} />
    </View><ThemedText style={{ fontSize: large ? 25 : 20, fontWeight: '700', letterSpacing: -.8, lineHeight: large ? 34 : 28 }}>KlassMate</ThemedText>
  </View>;
}
export function IconButton({ name, label, onPress, disabled, selected }: { name: IconName; label: string; onPress: () => void; disabled?: boolean; selected?: boolean }) {
  const t = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [{ width: 46, height: 46, borderRadius: 13, borderWidth: 1, borderColor: t.border, backgroundColor: selected ? t.primaryLight : t.background, alignItems: 'center', justifyContent: 'center', opacity: disabled ? .45 : pressed ? .7 : 1 }]}><Icon name={name} size={22} /></Pressable>;
}
export function Panel({ children, soft = false, style }: { children: ReactNode; soft?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme(); return <View style={[ui.panel, { borderColor: soft ? t.activeBorder : t.border, backgroundColor: soft ? t.backgroundElement : t.background }, style]}>{children}</View>;
}
export function Row({ title, subtitle, icon, leading, trailing, onPress, expanded, selected, border = true, minHeight = 56 }: {
  title: string; subtitle?: string; icon?: IconName; leading?: ReactNode; trailing?: ReactNode; onPress?: () => void; expanded?: boolean; selected?: boolean; border?: boolean; minHeight?: number;
}) {
  const t = useTheme();
  const content = <>{leading ?? (icon && <Icon name={icon} size={20} />)}<View style={ui.flex}><ThemedText style={{ fontSize: 14.5, lineHeight: 21, fontWeight: '600' }}>{title}</ThemedText>{subtitle ? <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, marginTop: 3 }}>{subtitle}</ThemedText> : null}</View>{trailing}{onPress && <Icon name={expanded === undefined ? 'chevron' : expanded ? 'up' : 'down'} size={17} />}</>;
  const style: StyleProp<ViewStyle> = [ui.row, { minHeight, borderBottomWidth: border ? StyleSheet.hairlineWidth : 0, borderColor: t.border, backgroundColor: selected ? t.backgroundElement : undefined }];
  return onPress ? <Pressable accessibilityRole="button" accessibilityState={{ expanded, selected }} onPress={onPress} style={({ pressed }) => [style, pressed && { backgroundColor: t.primaryLight }]}>{content}</Pressable> : <View style={style}>{content}</View>;
}
export function SectionHeading({ children, icon, right }: { children: ReactNode; icon?: IconName; right?: ReactNode }) {
  return <View style={[ui.line, { gap: 8 }]}>{icon && <Icon name={icon} size={19} />}<ThemedText type="subtitle" style={[ui.flex, { fontSize: 17 }]}>{children}</ThemedText>{right}</View>;
}
export function Segments<T extends string>({ options, value, onChange }: { options: { value: T; label: string; icon?: IconName }[]; value: T; onChange: (v: T) => void }) {
  const t = useTheme(); return <View style={[ui.line, { borderRadius: 12, padding: 4, gap: 3, backgroundColor: t.primaryLight }]}>
    {options.map(o => <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: value === o.value }} onPress={() => onChange(o.value)} style={[ui.flex, ui.line, { justifyContent: 'center', flexWrap: 'wrap', paddingHorizontal: 4, paddingVertical: 9, minHeight: 44, gap: 5, borderRadius: 9, backgroundColor: value === o.value ? t.primary : 'transparent' }]}>
      {o.icon && <Icon name={o.icon} size={16} color={value === o.value ? t.onPrimary : t.primaryPressed} />}<ThemedText style={{ fontSize: 12, fontWeight: '600', textAlign: 'center', color: value === o.value ? t.onPrimary : t.primaryPressed }}>{o.label}</ThemedText>
    </Pressable>)}
  </View>;
}
export function Steps({ count, position, label }: { count: number; position: number; label: string }) {
  const t = useTheme(); return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 1, max: count, now: position + 1 }} style={[ui.line, { gap: 5 }]}>
    {Array.from({ length: Math.min(count, 40) }, (_, i) => <View key={i} style={{ flex: 1, height: 5, borderRadius: 5, backgroundColor: i <= position / Math.max(1, count / 40) ? t.primary : t.border }} />)}
  </View>;
}
export function Ring({ percent, small = false }: { percent: number; small?: boolean }) {
  const t = useTheme(); const { width } = useWindowDimensions();
  const size = small ? width <= 365 ? 56 : 68 : width <= 360 ? 84 : 100;
  const stroke = small ? 6 : 8; const radius = (size - stroke) / 2; const circumference = 2 * Math.PI * radius;
  const bounded = Math.min(100, Math.max(0, percent));
  return <View accessibilityRole="progressbar" accessibilityLabel="Completion" accessibilityValue={{ min: 0, max: 100, now: bounded }} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}><Circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={t.primaryLight} strokeWidth={stroke} /><Circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={t.primary} strokeWidth={stroke} strokeDasharray={`${circumference} ${circumference}`} strokeDashoffset={circumference * (1 - bounded / 100)} rotation={-90} origin={`${size / 2}, ${size / 2}`} /></Svg>
    <ThemedText style={{ fontSize: small ? width <= 365 ? 14 : 17 : 24, fontWeight: '700', letterSpacing: -.6 }}>{Math.round(bounded)}%</ThemedText>
  </View>;
}
export const ui = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 }, flex: { flex: 1, minWidth: 0 },
  stack: { gap: 17 }, panel: { borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 12, paddingHorizontal: 13, minHeight: 56 },
  inset: { padding: 15, gap: 12 }, actions: { marginTop: 'auto', paddingTop: 8, gap: 10 },
});
