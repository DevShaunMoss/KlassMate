import type { ReactNode } from 'react';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';

type ScreenProps = {
  title?: string;
  subtitle?: string;
  scroll?: boolean;
  back?: boolean;
  scrollAccessory?: ReactNode;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onScrollLayout?: (event: LayoutChangeEvent) => void;
  children: ReactNode;
};

export function Screen({ title, subtitle, scroll = true, back = false, scrollAccessory, onScroll, onScrollLayout, children }: ScreenProps) {
  const body = scroll ? (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}
      onScroll={onScroll} onLayout={onScrollLayout} scrollEventThrottle={16}>
      {children}
    </ScrollView>
  ) : (
    <View style={styles.fixedContent}>{children}</View>
  );

  return (
    <ThemedView style={styles.background}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          {(title || subtitle || back) && (
            <View style={styles.header}>
              {back ? <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)')} style={styles.backButton}>
                <ThemedText type="smallBold" style={{ color: Colors.light.primary }}>‹  Back</ThemedText>
              </Pressable> : null}
              {title && <ThemedText type="subtitle">{title}</ThemedText>}
              {subtitle && <ThemedText themeColor="textSecondary">{subtitle}</ThemedText>}
            </View>
          )}
          {scrollAccessory ? <View style={styles.accessory}>{scrollAccessory}</View> : null}
          <View style={styles.body}>{body}</View>
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.three,
  },
  header: {
    gap: Spacing.one,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
  },
  backButton: { alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center', paddingRight: Spacing.three },
  accessory: { paddingBottom: Spacing.two },
  body: {
    flex: 1,
  },
  scrollContent: {
    gap: Spacing.three,
    paddingBottom: Spacing.five,
  },
  fixedContent: {
    flex: 1,
    paddingBottom: Spacing.three,
  },
});
