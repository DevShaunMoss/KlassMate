import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Button } from '@/components/learner/button';
import { ErrorState, LoadingState } from '@/components/learner/data-states';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getSubscription } from '@/lib/queries';
import { getSupabase } from '@/lib/supabase';

export default function AccountScreen() {
  const queryClient = useQueryClient();
  const subscriptionQuery = useQuery({
    queryKey: ['subscription'],
    queryFn: getSubscription,
  });
  const signOut = useMutation({
    mutationFn: async () => {
      const { error } = await getSupabase().auth.signOut();
      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.clear();
      router.replace('/auth');
    },
  });

  if (subscriptionQuery.isPending) {
    return (
      <Screen title="Account">
        <LoadingState message="Loading your account…" />
      </Screen>
    );
  }

  const subscription = subscriptionQuery.data;

  return (
    <Screen title="Account">
      {subscriptionQuery.isError && (
        <>
          <ErrorState message={subscriptionQuery.error.message} />
          <Button
            variant="secondary"
            accessibilityLabel="Try loading subscription details again"
            onPress={() => subscriptionQuery.refetch()}>
            Retry account details
          </Button>
        </>
      )}

      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">Subscription</ThemedText>
        <ThemedText>
          Status: {subscription?.status ?? 'No active plan'}
        </ThemedText>
        <ThemedText themeColor="textSecondary">K XX / month</ThemedText>
        {subscription?.plan_name && (
          <ThemedText type="small" themeColor="textSecondary">
            {subscription.plan_name}
          </ThemedText>
        )}
      </ThemedView>

      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">How to pay</ThemedText>
        <ThemedText>
          Pay by mobile money, then send the confirmation. Your access is activated after we confirm payment.
        </ThemedText>
      </ThemedView>

      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">Help</ThemedText>
        <ThemedText themeColor="textSecondary">
          For help with your account, contact your school’s KlassMate administrator.
        </ThemedText>
      </ThemedView>

      {signOut.isError && (
        <ErrorState message={signOut.error.message} />
      )}
      <Button
        accessibilityLabel="Sign out of KlassMate"
        disabled={signOut.isPending}
        onPress={() => signOut.mutate()}>
        {signOut.isPending ? 'Signing out…' : 'Sign out'}
      </Button>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
});
