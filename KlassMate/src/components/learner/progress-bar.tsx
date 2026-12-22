import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ProgressBarProps = {
  value: number;
  label: string;
  showPercent?: boolean;
};

export function ProgressBar({ value, label, showPercent = true }: ProgressBarProps) {
  const theme = useTheme();
  const boundedValue = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <View style={styles.container}>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: 100, now: boundedValue, text: boundedValue + '%' }}
        style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
        <View
          style={[
            styles.fill,
            {
              backgroundColor: theme.primary,
              width: boundedValue + '%',
            },
          ]}
        />
      </View>
      {showPercent && (
        <ThemedText type="small" themeColor="textSecondary">
          {boundedValue}%
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  track: {
    height: Spacing.two,
    flex: 1,
    overflow: 'hidden',
    borderRadius: Spacing.two,
  },
  fill: {
    height: '100%',
  },
});
