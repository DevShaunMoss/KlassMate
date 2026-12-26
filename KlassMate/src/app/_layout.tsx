import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { LearnerProvider, useLearner } from '@/hooks/learner-provider';
import { useTheme } from '@/hooks/use-theme';
import { StartupTransition } from '@/components/learner/startup-transition';
SplashScreen.preventAutoHideAsync().catch(() => undefined);
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false }, mutations: { retry: 0 } } });
function Navigation() {
  const { scheme, user, ready } = useLearner(); const t = useTheme();
  useEffect(() => { void SystemUI.setBackgroundColorAsync(t.background).catch(() => {}); }, [t.background]);
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  if (!ready) return null;
  return <ThemeProvider value={{ ...base, colors: { ...base.colors, primary: t.primary, background: t.background, card: t.background, text: t.text, border: t.border } }}>
    <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.background } }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!user}><Stack.Screen name="auth" /></Stack.Protected>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" /><Stack.Screen name="subject/[id]" /><Stack.Screen name="topic/[id]" />
        <Stack.Screen name="lesson/[id]" /><Stack.Screen name="quiz/[lessonId]" /><Stack.Screen name="quiz/result" />
        <Stack.Screen name="quiz/review" /><Stack.Screen name="quiz/history" /><Stack.Screen name="practice" />
        <Stack.Screen name="account/[page]" /><Stack.Screen name="progress/[subjectId]" />
      </Stack.Protected>
    </Stack>
  </ThemeProvider>;
}
export default function RootLayout() {
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular: require('@expo-google-fonts/plus-jakarta-sans/400Regular/PlusJakartaSans_400Regular.ttf'),
    PlusJakartaSans_500Medium: require('@expo-google-fonts/plus-jakarta-sans/500Medium/PlusJakartaSans_500Medium.ttf'),
    PlusJakartaSans_600SemiBold: require('@expo-google-fonts/plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf'),
    PlusJakartaSans_700Bold: require('@expo-google-fonts/plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf'),
  });
  return <QueryClientProvider client={queryClient}><LearnerProvider fontsLoaded={loaded}><StartupTransition fontsReady={loaded || !!error}><Navigation /></StartupTransition></LearnerProvider></QueryClientProvider>;
}
