import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { getOptionalSupabase, getSupabase } from '@/lib/supabase';
import { defaultPreferences, parsePreferences, preferenceKey, readingSizes, type Preferences } from '@/lib/preferences';

type LearnerContext = {
  user: User | null; ready: boolean; preferences: Preferences; preferenceError: string | null;
  setPreferences: (patch: Partial<Preferences> | ((old: Preferences) => Preferences)) => void;
  scheme: 'light' | 'dark'; fontsLoaded: boolean;
};
const Context = createContext<LearnerContext>({ user: null, ready: false, preferences: defaultPreferences, preferenceError: null, setPreferences: () => {}, scheme: 'light', fontsLoaded: false });

export function LearnerProvider({ children, fontsLoaded }: { children: ReactNode; fontsLoaded: boolean }) {
  const cache = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(() => !getOptionalSupabase());
  const [preferences, setValue] = useState<Preferences>(defaultPreferences);
  const [preferenceError, setError] = useState<string | null>(null);
  const current = useRef<{ id: string | null; prefs: Preferences }>({ id: null, prefs: defaultPreferences });
  const pendingWrite = useRef(Promise.resolve());
  const system = useColorScheme();
  useEffect(() => {
    const client = getOptionalSupabase();
    if (!client) return;
    let mounted = true;
    let generation = 0;
    async function receive(next: User | null) {
      if (!mounted) return;
      if (current.current.id === (next?.id ?? null) && next && generation > 0) { setUser(next); return; }
      const revision = ++generation;
      current.current = { id: next?.id ?? null, prefs: defaultPreferences };
      setReady(false); setUser(next); setValue(defaultPreferences); setError(null);
      await cache.cancelQueries(); cache.clear();
      try {
        const raw = next ? await AsyncStorage.getItem(preferenceKey(next.id)) : null;
        if (!mounted || generation !== revision) return;
        const prefs = parsePreferences(raw);
        current.current = { id: next?.id ?? null, prefs }; setValue(prefs);
      } catch {
        if (mounted && generation === revision) setError('Your device settings could not be restored. Try reopening the app.');
      } finally { if (mounted && generation === revision) setReady(true); }
    }
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => { void receive(session?.user ?? null); });
    void client.auth.getSession().then(({ data }) => { if (generation === 0) void receive(data.session?.user ?? null); }).catch(() => { if (mounted) setReady(true); });
    return () => { mounted = false; generation++; subscription.unsubscribe(); };
  }, [cache]);
  const setPreferences = useCallback((patch: Partial<Preferences> | ((old: Preferences) => Preferences)) => {
    const { id, prefs } = current.current;
    if (!id || id !== user?.id) return;
    const next = typeof patch === 'function' ? patch(prefs) : { ...prefs, ...patch };
    current.current = { id, prefs: next }; setValue(next);
    pendingWrite.current = pendingWrite.current.catch(() => {}).then(() => AsyncStorage.setItem(preferenceKey(id), JSON.stringify(next))).then(() => {
      if (current.current.id === id) setError(null);
    }).catch(() => { if (current.current.id === id) setError('Changes could not be saved on this device. Please try again.'); });
  }, [user?.id]);
  const scheme = preferences.appearance === 'system' ? system === 'dark' ? 'dark' : 'light' : preferences.appearance;
  return <Context value={{ user, ready, preferences, preferenceError, setPreferences, scheme, fontsLoaded }}>{children}</Context>;
}
export const useLearner = () => useContext(Context);
export const useReadingSize = () => readingSizes(useLearner().preferences.readingSize);
export async function saveProfile(displayName: string, avatar: string) {
  const { error } = await getSupabase().auth.updateUser({ data: { display_name: displayName.trim(), profile_icon: avatar } });
  if (error) throw error;
}
