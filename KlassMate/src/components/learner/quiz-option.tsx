import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type QuizOptionState = 'correct' | 'selected_wrong' | undefined;

type QuizOptionProps = {
  letter: string;
  text: string;
  selected: boolean;
  disabled: boolean;
  state?: QuizOptionState;
  onPress: () => void;
};

export function QuizOption({
  letter,
  text,
  selected,
  disabled,
  state,
  onPress,
}: QuizOptionProps) {
  const theme = useTheme();
  const statusLabel =
    state === 'correct'
      ? 'Correct answer'
      : state === 'selected_wrong'
        ? 'Your answer, incorrect'
        : undefined;
  const label = 'Option ' + letter + ': ' + text + (statusLabel ? '. ' + statusLabel : '');

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        {
          backgroundColor: selected || state ? theme.backgroundSelected : theme.backgroundElement,
          borderColor: selected || state ? theme.text : theme.backgroundElement,
        },
        pressed && !disabled && styles.pressed,
      ]}>
      <View style={styles.row}>
        <ThemedText type="smallBold">{letter}</ThemedText>
        <View style={styles.copy}>
          <ThemedText>{text}</ThemedText>
          {statusLabel && (
            <ThemedText type="smallBold" themeColor="textSecondary">
              {statusLabel}
            </ThemedText>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    minHeight: 56,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'center',
  },
  copy: {
    flex: 1,
    gap: Spacing.one,
  },
  pressed: {
    opacity: 0.78,
  },
});