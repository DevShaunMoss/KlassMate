import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomNavigation, type TabName } from '@/components/learner/navigation';
import { useTheme } from '@/hooks/use-theme';
export default function LearnerTabsLayout() {
  const t = useTheme(); const insets = useSafeAreaInsets();
  return <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: t.background } }} tabBar={({ state, emitter, navigateToTab }) =>
    <BottomNavigation bottomInset={insets.bottom} active={state.routes[state.index].name as TabName} onSelect={name => {
      const route = state.routes.find(r => r.name === name)!;
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!event.defaultPrevented) navigateToTab(route.key);
    }} />}>
    <Tabs.Screen name="index" options={{ title: 'Learn' }} /><Tabs.Screen name="progress" options={{ title: 'Progress' }} /><Tabs.Screen name="account" options={{ title: 'Account' }} />
  </Tabs>;
}
