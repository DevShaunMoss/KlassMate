import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Image, StyleSheet, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useLearner } from '@/hooks/learner-provider';
import { useTheme } from '@/hooks/use-theme';

// The native mark and this 208 dp canvas use the same original transparent asset.
// The wordmark sits below it, clear of Android's circular splash mask.
export function StartupTransition({ fontsReady, children }: { fontsReady: boolean; children: ReactNode }) {
  const { ready, scheme } = useLearner();
  const theme = useTheme();
  const [visible, setVisible] = useState(true);
  const [laidOut, setLaidOut] = useState(false);
  const [markLoaded, setMarkLoaded] = useState(false);
  const [wordmarkLoaded, setWordmarkLoaded] = useState<'light' | 'dark' | null>(null);
  const [opacity] = useState(() => new Animated.Value(1));
  const [brandOpacity] = useState(() => new Animated.Value(1));
  const [scale] = useState(() => new Animated.Value(1));
  const reduceMotion = useRef(true);
  const started = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; opacity.stopAnimation(); brandOpacity.stopAnimation(); scale.stopAnimation(); };
  }, [opacity, brandOpacity, scale]);
  useEffect(() => {
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (alive) reduceMotion.current = value; }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      reduceMotion.current = value;
      if (value && started.current) {
        opacity.stopAnimation(); brandOpacity.stopAnimation(); scale.stopAnimation();
        setVisible(false);
      }
    });
    return () => { alive = false; sub.remove(); };
  }, [opacity, brandOpacity, scale]);
  useEffect(() => {
    if (!ready || !fontsReady || !laidOut || !markLoaded || wordmarkLoaded !== scheme || started.current) return;
    started.current = true;
    // The native screen stays until both app routing and decoded branding exist.
    void SplashScreen.hideAsync().catch(() => {}).then(() => {
      if (!mounted.current) return;
      if (reduceMotion.current) { setVisible(false); return; }
      // Remove branding before exposing auth's own logo: never two visible logos.
      Animated.sequence([
        Animated.parallel([
          Animated.timing(brandOpacity, { toValue: 0, duration: 140, useNativeDriver: true, isInteraction: false }),
          Animated.timing(scale, { toValue: 1.025, duration: 140, useNativeDriver: true, isInteraction: false }),
        ]),
        Animated.timing(opacity, { toValue: 0, duration: 80, useNativeDriver: true, isInteraction: false }),
      ]).start(({ finished }) => { if (mounted.current && finished) setVisible(false); });
    });
  }, [ready, fontsReady, laidOut, markLoaded, wordmarkLoaded, scheme, opacity, brandOpacity, scale]);
  return <View style={[styles.root, { backgroundColor: theme.background }]}>
    <View style={styles.root} accessibilityElementsHidden={visible} importantForAccessibility={visible ? 'no-hide-descendants' : 'auto'}>{fontsReady ? children : null}</View>
    {visible && <Animated.View onLayout={() => setLaidOut(true)} accessibilityRole="image" accessibilityLabel="KlassMate" style={[StyleSheet.absoluteFill, { backgroundColor: theme.background, opacity }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: brandOpacity, transform: [{ scale }] }]}>
        <Image accessible={false} source={require('@/assets/brand/splash-mark.png')} onLoadEnd={() => setMarkLoaded(true)} style={styles.mark} resizeMode="contain" fadeDuration={0} />
        <Image key={scheme} accessible={false} source={scheme === 'dark' ? require('@/assets/brand/wordmark-dark.png') : require('@/assets/brand/wordmark-light.png')} onLoadEnd={() => setWordmarkLoaded(scheme)} style={styles.wordmark} resizeMode="contain" fadeDuration={0} />
      </Animated.View>
    </Animated.View>}
  </View>;
}
const styles = StyleSheet.create({
  root: { flex: 1 },
  mark: { position: 'absolute', width: 208, height: 208, left: '50%', top: '50%', marginLeft: -104, marginTop: -104 },
  wordmark: { position: 'absolute', width: 208, height: 36, left: '50%', top: '50%', marginLeft: -104, marginTop: 56 },
});
