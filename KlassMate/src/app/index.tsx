import { useEffect } from 'react';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { LoadingState } from '@/components/learner/data-states';
import { Screen } from '@/components/learner/screen';
import { getLearnerProfile, getTopics } from '@/lib/queries';
import { getOptionalSupabase } from '@/lib/supabase';

export default function EntryScreen() {
  const queryClient = useQueryClient();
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
      if (error || !data.session) {
        router.replace('/auth');
        return;
      }
      return Promise.all([
        queryClient.fetchQuery({ queryKey: ['learner-profile'], queryFn: getLearnerProfile }),
        queryClient.fetchQuery({ queryKey: ['topics'], queryFn: getTopics }),
      ]).catch(() => undefined).then(() => {
        if (active) router.replace('/(tabs)');
      });
    }).catch(() => {
      if (active) {
        router.replace('/auth');
      }
    });

    return () => {
      active = false;
    };
  }, [queryClient]);

  return (
    <Screen>
      <LoadingState message="Opening KlassMate…" />
    </Screen>
  );
}
