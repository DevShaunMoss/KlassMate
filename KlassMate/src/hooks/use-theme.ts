/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { Colors } from '@/constants/theme';
import { useLearner } from '@/hooks/learner-provider';
export function useTheme() {
  return Colors[useLearner().scheme];
}
