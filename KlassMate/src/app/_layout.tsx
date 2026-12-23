import { DefaultTheme, Stack, ThemeProvider, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import * as SplashScreen from 'expo-splash-screen';

import { getOptionalSupabase } from '@/lib/supabase';

SplashScreen.preventAutoHideAsync().catch(() => undefined);
SplashScreen.setOptions({ duration: 320, fade: true });

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

function AuthQuerySync() {
  useEffect(() => {
    const client = getOptionalSupabase();
    if (!client) {
      return;
    }

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        queryClient.clear();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  return null;
}

function StartupSplashController() {
  const segments = useSegments();
  const hidden = useRef(false);

  useEffect(() => {
    if (hidden.current || !segments.length) {
      return;
    }
    hidden.current = true;
    void SplashScreen.hideAsync().catch(() => undefined);
  }, [segments]);

  return null;
}

export default function RootLayout() {
  return (
    <ThemeProvider value={DefaultTheme}>
      <QueryClientProvider client={queryClient}>
        <AuthQuerySync />
        <StartupSplashController />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="auth" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="topic/[id]" />
          <Stack.Screen name="lesson/[id]" />
          <Stack.Screen name="quiz/[lessonId]" />
          <Stack.Screen name="quiz/result" />
        </Stack>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
