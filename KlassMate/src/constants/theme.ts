/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#15343C',
    background: '#ffffff',
    backgroundElement: '#F4F6F7',
    backgroundSelected: '#E5E8E9',
    textSecondary: '#707985',
    primary: '#00838D',
    primaryPressed: '#006F78',
    primaryLight: '#E6F4F4',
    gold: '#F2AE3D',
    border: '#DFE3E5',
    success: '#16834A',
    successBackground: '#EFF9F2',
    warning: '#B85C12',
    warningBackground: '#FFF5E8',
    danger: '#B42318',
    dangerBackground: '#FFF1F0',
  },
  dark: {
    text: '#15343C',
    background: '#ffffff',
    backgroundElement: '#F4F6F7',
    backgroundSelected: '#E5E8E9',
    textSecondary: '#707985',
    primary: '#00838D',
    primaryPressed: '#006F78',
    primaryLight: '#E6F4F4',
    gold: '#F2AE3D',
    border: '#DFE3E5',
    success: '#16834A',
    successBackground: '#EFF9F2',
    warning: '#B85C12',
    warningBackground: '#FFF5E8',
    danger: '#B42318',
    dangerBackground: '#FFF1F0',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
