import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = {
  children: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'link';
};

export function Button({
  children,
  onPress,
  accessibilityLabel,
  disabled = false,
  variant = 'primary',
}: ButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && [styles.primary, { backgroundColor: theme.text }],
        variant === 'secondary' && [styles.secondary, { backgroundColor: theme.backgroundElement }],
        variant === 'link' && styles.link,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <ThemedText
        type="smallBold"
        themeColor={variant === 'primary' ? 'background' : 'text'}
        style={variant === 'link' ? styles.linkText : styles.label}>
        {children}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  primary: {},
  secondary: {},
  link: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.one,
  },
  label: {
    textAlign: 'center',
  },
  linkText: {
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.76,
  },
  disabled: {
    opacity: 0.55,
  },
});