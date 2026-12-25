import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLearner } from '@/hooks/learner-provider';
export type ThemedTextProps = TextProps & { type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code'; themeColor?: ThemeColor };
export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const { fontsLoaded } = useLearner();
  const flat: TextStyle = StyleSheet.flatten([styles[type], style]) ?? {};
  const weight = Number(flat.fontWeight ?? 400);
  const family = weight >= 700 ? 'PlusJakartaSans_700Bold' : weight >= 600 ? 'PlusJakartaSans_600SemiBold' : weight >= 500 ? 'PlusJakartaSans_500Medium' : 'PlusJakartaSans_400Regular';
  return <Text style={[{ color: type === 'linkPrimary' ? theme.primary : theme[themeColor ?? 'text'] }, flat, fontsLoaded && type !== 'code' && { fontFamily: family, fontWeight: 'normal' }]} {...rest} />;
}
const styles = StyleSheet.create({
  default: { fontSize: 15, lineHeight: 23, fontWeight: '400' },
  small: { fontSize: 13, lineHeight: 19, fontWeight: '400' },
  smallBold: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  title: { fontSize: 25, lineHeight: 31, fontWeight: '700', letterSpacing: -.8 },
  subtitle: { fontSize: 19, lineHeight: 25, fontWeight: '700', letterSpacing: -.5 },
  link: { fontSize: 14, lineHeight: 22, fontWeight: '600' },
  linkPrimary: { fontSize: 14, lineHeight: 22, fontWeight: '600' },
  code: { fontSize: 12, fontFamily: 'monospace' },
});
