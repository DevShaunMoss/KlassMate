import type { ReactNode, Ref } from 'react';
import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Brand, IconButton, ui } from './ui';
import { Icon, type IconName } from './icon';
import { BottomNavigation, type TabName } from './navigation';

type ScreenProps = {
  title?: string; subtitle?: string; scroll?: boolean; back?: boolean; brand?: boolean; level?: string;
  titleIcon?: IconName; action?: ReactNode; onBack?: () => void; bottomTab?: TabName; tabScreen?: boolean;
  scrollAccessory?: ReactNode; onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onScrollLayout?: (event: LayoutChangeEvent) => void; scrollRef?: Ref<import('react').ComponentRef<typeof ScrollView>>;
  onContentSizeChange?: (w: number, h: number) => void; children: ReactNode;
};
export function goBack() { if (router.canGoBack()) router.back(); else router.replace('/(tabs)'); }
export function Screen({ title, subtitle, scroll = true, back = false, brand = false, level, titleIcon, action, onBack, bottomTab, tabScreen, scrollAccessory, onScroll, onScrollLayout, scrollRef, onContentSizeChange, children }: ScreenProps) {
  const t = useTheme(); const { width } = useWindowDimensions(); const inset = width <= 365 ? 12 : 19;
  const header = title || brand || back;
  return <SafeAreaView edges={tabScreen ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']} style={[styles.background, { backgroundColor: t.background }]}>
    <KeyboardAvoidingView style={styles.background} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        {header && <View style={[styles.header, { marginHorizontal: inset, borderColor: t.border }]}>
          {back && <IconButton name="back" label="Go back" onPress={onBack ?? goBack} />}
          {brand ? <View style={ui.flex}><Brand /></View> : <View style={[ui.line, ui.flex, { justifyContent: level ? 'flex-start' : 'center', gap: 7 }]}>{titleIcon && <Icon name={titleIcon} />}<ThemedText style={{ fontSize: level ? width <= 365 ? 18 : 21 : 17, fontWeight: '700', letterSpacing: -.4, flexShrink: 1 }}>{title}</ThemedText></View>}
          {level ? <View style={[ui.line, { gap: 6, flexShrink: 0 }]}><Icon name="graduation" /><ThemedText type="smallBold">{level}</ThemedText></View> : action ?? (back && <View style={{ width: 46 }} />)}
        </View>}
        {subtitle && <ThemedText themeColor="textSecondary" type="small" style={{ marginHorizontal: inset, paddingTop: 12 }}>{subtitle}</ThemedText>}
        {scrollAccessory && <View style={{ marginHorizontal: inset }}>{scrollAccessory}</View>}
        {scroll ? <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} onScroll={onScroll} onLayout={onScrollLayout} onContentSizeChange={onContentSizeChange} scrollEventThrottle={150} contentContainerStyle={[styles.content, { paddingHorizontal: inset }]}>{children}</ScrollView> : <View style={[styles.fixed, { paddingHorizontal: inset }]}>{children}</View>}
        {bottomTab && <BottomNavigation active={bottomTab} />}
      </View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  background: { flex: 1 }, container: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, paddingVertical: 9 },
  content: { flexGrow: 1, gap: 17, paddingTop: 19, paddingBottom: 20 }, fixed: { flex: 1, paddingTop: 15, paddingBottom: 16 },
});
