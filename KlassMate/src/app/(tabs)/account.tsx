import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Button } from '@/components/learner/button';
import { ErrorState, LoadingState } from '@/components/learner/data-states';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getLearnerProfile } from '@/lib/queries';
import { getSupabase } from '@/lib/supabase';

export default function AccountScreen() {
 const queryClient = useQueryClient();
 const profile = useQuery({ queryKey: ['learner-profile'], queryFn: getLearnerProfile });
 const email = useQuery({ queryKey: ['learner-email'], queryFn: async () => {
  const { data, error } = await getSupabase().auth.getUser();
  if (error) throw error;
  return data.user?.email ?? 'Email unavailable';
 } });
 const signOut = useMutation({
  mutationFn: async () => { const { error } = await getSupabase().auth.signOut(); if (error) throw error; },
  onSuccess: () => { queryClient.clear(); router.replace('/auth'); },
 });
 if (profile.isPending) return <Screen title="Account"><LoadingState message="Loading your account…" /></Screen>;
 if (profile.isError) return <Screen title="Account"><ErrorState message={profile.error.message} /><Button accessibilityLabel="Try loading profile again" onPress={() => profile.refetch()}>Try again</Button></Screen>;
 const learner = profile.data;
 return <Screen title="Account">
  <ThemedView type="backgroundElement" style={styles.card}>
   <ThemedText type="smallBold">Learner profile</ThemedText>
   <ThemedText>Username: {learner.username}</ThemedText>
   {email.isPending ? <LoadingState message="Loading account email…" /> : email.isError
    ? <ErrorState message="Account email could not be loaded." />
    : <ThemedText>Email: {email.data}</ThemedText>}
   <ThemedText>Current level: {learner.levelName}</ThemedText>
  </ThemedView>
  <ThemedView type="backgroundElement" style={styles.card}>
   <ThemedText type="smallBold">Help</ThemedText>
   <ThemedText themeColor="textSecondary">For account or access help, contact your KlassMate administrator.</ThemedText>
  </ThemedView>
  {signOut.isError ? <ErrorState message={signOut.error.message} /> : null}
  <Button accessibilityLabel="Sign out of KlassMate" disabled={signOut.isPending} onPress={() => signOut.mutate()}>
   {signOut.isPending ? 'Signing out…' : 'Sign out'}
  </Button>
 </Screen>;
}
const styles = StyleSheet.create({ card: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three } });
