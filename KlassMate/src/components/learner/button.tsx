import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { Icon, type IconName } from './icon';
export function Button({ children, onPress, accessibilityLabel, disabled = false, variant = 'primary', icon, style }: {
  children: ReactNode; onPress: () => void; accessibilityLabel: string; disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'link'; icon?: IconName; style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme(); const color = disabled ? t.textSecondary : variant === 'primary' ? t.onPrimary : t.primaryPressed;
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [{ minHeight: variant === 'link' ? 44 : 51, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 13, borderWidth: variant === 'secondary' ? 1 : 0, borderColor: t.border,
      backgroundColor: variant === 'primary' ? disabled ? t.primaryLight : t.primary : 'transparent', alignItems: 'center', justifyContent: 'center', opacity: pressed ? .75 : 1 }, style]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }}>{typeof children === 'string' || typeof children === 'number' ? <ThemedText style={{ fontSize: 15, lineHeight: 21, fontWeight: '600', color, textAlign: 'center', flexShrink: 1 }}>{children}</ThemedText> : children}{icon && <Icon name={icon} size={19} color={color} />}</View>
  </Pressable>;
}
