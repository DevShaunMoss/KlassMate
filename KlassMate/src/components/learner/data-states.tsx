import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type StateProps = {
  message?: string;
  title?: string;
};

export function LoadingState({ message = 'Loading…' }: StateProps) {
  return (
    <View accessibilityRole="progressbar" style={styles.container}>
      <ThemedText themeColor="textSecondary">{message}</ThemedText>
    </View>
  );
}

export function ErrorState({ message, title = 'We could not load this page.' }: StateProps) {
  const theme = useTheme();
  return (
    <View accessibilityRole="alert" style={[styles.container, { backgroundColor: theme.dangerBackground }]}>
      <ThemedText type="smallBold" themeColor="danger">{title}</ThemedText>
      {message && <ThemedText themeColor="textSecondary">{message}</ThemedText>}
    </View>
  );
}

export function EmptyState({ message }: StateProps) {
  const theme = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="smallBold">Nothing here yet</ThemedText>
      {message && <ThemedText themeColor="textSecondary">{message}</ThemedText>}
    </View>
  );
}

export function SuccessState({ message }: StateProps) {
  const theme = useTheme();
  return (
    <View accessibilityLiveRegion="polite" style={[styles.container, { backgroundColor: theme.successBackground }]}>
      <ThemedText type="smallBold" themeColor="success">{message}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.two,
    borderWidth: 1,
    borderColor: 'transparent',
  },
});
