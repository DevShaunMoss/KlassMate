import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

type StateProps = {
  message?: string;
};

export function LoadingState({ message = 'Loading…' }: StateProps) {
  return (
    <View accessibilityRole="progressbar" style={styles.container}>
      <ThemedText themeColor="textSecondary">{message}</ThemedText>
    </View>
  );
}

export function ErrorState({ message }: StateProps) {
  return (
    <View accessibilityRole="alert" style={styles.container}>
      <ThemedText type="smallBold">We could not load this page.</ThemedText>
      {message && <ThemedText themeColor="textSecondary">{message}</ThemedText>}
    </View>
  );
}

export function EmptyState({ message }: StateProps) {
  return (
    <View style={styles.container}>
      <ThemedText type="smallBold">Nothing here yet</ThemedText>
      {message && <ThemedText themeColor="textSecondary">{message}</ThemedText>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.two,
  },
});