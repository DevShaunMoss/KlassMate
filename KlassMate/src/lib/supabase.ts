import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from '@/lib/database.types';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
// Expo renders web routes in Node during export. Native AsyncStorage requires a
// browser window, so server rendering must not initialise persistent sessions.
const isServerRendering = Platform.OS === 'web' && typeof window === 'undefined';

export class SupabaseSetupError extends Error {
  constructor() {
    super('Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to your .env file.');
    this.name = 'SupabaseSetupError';
  }
}

const supabaseClient =
  supabaseUrl && supabasePublishableKey
    ? createClient<Database>(supabaseUrl, supabasePublishableKey, {
        auth: {
          storage: isServerRendering ? undefined : AsyncStorage,
          autoRefreshToken: !isServerRendering,
          persistSession: !isServerRendering,
          detectSessionInUrl: false,
        },
      })
    : null;

if (supabaseClient && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabaseClient.auth.startAutoRefresh();
    } else {
      supabaseClient.auth.stopAutoRefresh();
    }
  });
}

export function getSupabase(): SupabaseClient<Database> {
  if (!supabaseClient) {
    throw new SupabaseSetupError();
  }

  return supabaseClient;
}

export function getOptionalSupabase(): SupabaseClient<Database> | null {
  return supabaseClient;
}
