import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { Icon } from './icon';
export const avatarChoices = ['initial', 'book', 'sprout', 'atom', 'rocket'] as const;
export function Avatar({ name, value, size = 52 }: { name: string; value?: string; size?: number }) {
 const t = useTheme();
 return <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: t.primaryLight }}>
  {value && value !== 'initial' && avatarChoices.includes(value as typeof avatarChoices[number]) ? <Icon name={value as 'book' | 'sprout' | 'atom' | 'rocket'} size={size * .48} /> : <ThemedText style={{ color: t.primary, fontWeight: '700', fontSize: size * .43, lineHeight: size * .65 }}>{[...name.trim()][0]?.toUpperCase() || 'K'}</ThemedText>}
 </View>;
}
