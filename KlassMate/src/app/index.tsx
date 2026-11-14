import { useEffect } from 'react';
import { router } from 'expo-router';

import { LoadingState } from '@/components/learner/data-states';
import { Screen } from '@/components/learner/screen';
import { getOptionalSupabase } from '@/lib/supabase';

export default function EntryScreen() {
  useEffect(() => {
    let active = true;
    const client = getOptionalSupabase();

    if (!client) {
      router.replace('/auth');
      return () => {
        active = false;
      };
    }

    void client.auth.getSession().then(({ data, error }) => {
      if (!active) {
        return;
      }
      router.replace(error || !data.session ? '/auth' : '/(tabs)');
    }).catch(() => {
      if (active) {
        router.replace('/auth');
      }
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <Screen>
      <LoadingState message="Opening KlassMate…" />
    </Screen>
  );
}
