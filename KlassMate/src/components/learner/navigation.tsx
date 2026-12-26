import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { Icon, type IconName } from './icon';
export type TabName = 'index' | 'progress' | 'account';
const tabs: { name: TabName; label: string; icon: IconName }[] = [
  { name: 'index', label: 'Learn', icon: 'book' }, { name: 'progress', label: 'Progress', icon: 'progress' }, { name: 'account', label: 'Account', icon: 'user' },
];
export function BottomNavigation({ active, onSelect, bottomInset = 0 }: { active: TabName; onSelect?: (name: TabName) => void; bottomInset?: number }) {
  const t = useTheme(); return <View style={{ backgroundColor: t.background, borderTopWidth: 1, borderColor: t.border, paddingTop: 9, paddingBottom: 11 + bottomInset }}>
    <View style={{ flexDirection: 'row', maxWidth: 600, width: '100%', alignSelf: 'center' }}>{tabs.map(tab => <Pressable key={tab.name} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{ selected: active === tab.name }}
      onPress={() => onSelect ? onSelect(tab.name) : router.navigate(tab.name === 'index' ? '/(tabs)' : tab.name === 'progress' ? '/(tabs)/progress' : '/(tabs)/account')}
      style={{ flex: 1, alignItems: 'center', gap: 3, minHeight: 44 }}><View style={{ width: 55, height: 30, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: active === tab.name ? t.primaryLight : 'transparent' }}><Icon name={tab.icon} size={22} strokeWidth={active === tab.name ? 2.3 : 1.8} /></View>
      <ThemedText style={{ fontSize: 12, lineHeight: 17, fontWeight: active === tab.name ? '700' : '500', color: active === tab.name ? t.primaryPressed : t.textSecondary }}>{tab.label}</ThemedText>
    </Pressable>)}</View>
  </View>;
}
