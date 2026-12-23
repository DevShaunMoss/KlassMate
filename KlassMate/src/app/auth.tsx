import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  createEmailPasswordRequest, createRegistrationRequest, registrationFailure, safeAuthError,
  validateEmail, validatePasswordPair, validateUsername,
} from '@/lib/auth-logic';
import { getAvailableEducationLevels } from '@/lib/queries';
import type { EducationLevelCode } from '@/lib/database.types';
import { getOptionalSupabase, getSupabase, SupabaseSetupError } from '@/lib/supabase';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <View style={styles.field}><ThemedText type="smallBold">{label}</ThemedText>{children}</View>;
}

export default function AuthScreen() {
  const theme = useTheme();
  const configured = getOptionalSupabase() !== null;
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [level, setLevel] = useState<EducationLevelCode | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const levelsQuery = useQuery({
    queryKey: ['available-education-levels'],
    queryFn: getAvailableEducationLevels,
    enabled: creating && configured,
    staleTime: 60_000,
  });

  async function submit() {
    setErrorMessage(null);
    setStatusMessage(null);
    if (!configured) {
      setErrorMessage(new SupabaseSetupError().message);
      return;
    }
    setBusy(true);
    try {
      const client = getSupabase();
      if (creating) {
        const emailError = validateEmail(email);
        const usernameError = validateUsername(username);
        const passwordError = validatePasswordPair(password, confirmation);
        const available = levelsQuery.data?.some((item) => item.code === level) ?? false;
        if (emailError) throw new Error(emailError);
        if (usernameError) throw new Error(usernameError);
        if (passwordError) throw new Error(passwordError);
        if (!level || !available) throw new Error('Choose Form 1 to create your learner account.');
        const { data, error } = await client.auth.signUp(createRegistrationRequest({
          email, password, username, educationLevelCode: level,
        }));
        if (error) throw error;
        if (data.session) {
          router.replace('/(tabs)');
        } else {
          setCreating(false);
          setStatusMessage('Check your email for a confirmation link. After confirming, sign in.');
        }
      } else {
        if (!email.trim() || password.length < 1) throw new Error('Enter your email address and password.');
        const emailError = validateEmail(email);
        if (emailError) throw new Error(emailError);
        const { error } = await client.auth.signInWithPassword(createEmailPasswordRequest(email, password));
        if (error) throw new Error(safeAuthError());
        router.replace('/(tabs)');
      }
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : '';
      const localValidation = [
        'Enter your email address', 'Enter a valid email address', 'Use 3–24 characters:', 'Use a password',
        'The passwords do not match', 'Choose Form 1', 'Enter your username',
      ].some((prefix) => message.startsWith(prefix));
      if (creating && !localValidation) {
        const failure = registrationFailure(caught);
        // Do not log the raw Auth error: it may contain user supplied data or backend details.
        console.warn('[auth] signup failed', failure.diagnostic);
        setErrorMessage(failure.message);
      } else {
        setErrorMessage(localValidation ? message : message || safeAuthError());
      }
    } finally {
      setBusy(false);
    }
  }

  function toggleMode() {
    setCreating((value) => !value);
    setErrorMessage(null);
    setStatusMessage(null);
  }
  const inputStyle = [styles.input, { color: theme.text, backgroundColor: theme.background, borderColor: theme.border }];

  return (
    <Screen scroll={false}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.authScroll}>
      <View style={styles.form}>
        <View style={styles.heading}>
          <ThemedText type="subtitle">{creating ? 'Create your account' : 'Welcome back'}</ThemedText>
          <ThemedText themeColor="textSecondary">{creating ? 'Set up your learner profile to get started.' : 'Sign in to continue learning.'}</ThemedText>
        </View>
        {creating ? (
          <>
            <Field label="Username">
              <TextInput accessibilityLabel="Username" autoCapitalize="none" autoCorrect={false}
                value={username} onChangeText={setUsername} placeholder="e.g. learner_1" placeholderTextColor={PLACEHOLDER_COLOR} style={inputStyle} />
            </Field>
            <Field label="Email">
              <TextInput accessibilityLabel="Email" autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress"
                value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={PLACEHOLDER_COLOR} style={inputStyle} />
            </Field>
            <Field label="Education level">
              {levelsQuery.isPending ? <LoadingState message="Loading available levels…" /> : null}
              {levelsQuery.isError ? <ErrorState message="We could not load available grades and forms." /> : null}
              {!levelsQuery.isPending && !levelsQuery.isError && !levelsQuery.data?.length ? <EmptyState message="Registration will open when a level has published lessons." /> : null}
              <View style={styles.levelList}>
                {(levelsQuery.data ?? []).map((item) => (
                  <Button key={item.code} variant={level === item.code ? 'primary' : 'secondary'}
                    accessibilityLabel={'Select ' + item.name + (level === item.code ? ', currently selected' : '')} onPress={() => setLevel(item.code)}>{item.name}</Button>
                ))}
              </View>
            </Field>
            <Field label="Password">
              <TextInput accessibilityLabel="Password" autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" secureTextEntry
                value={password} onChangeText={setPassword} placeholder="At least 8 characters" placeholderTextColor={PLACEHOLDER_COLOR} style={inputStyle} />
            </Field>
            <Field label="Confirm password">
              <TextInput accessibilityLabel="Confirm password" autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" secureTextEntry
                value={confirmation} onChangeText={setConfirmation} placeholder="Enter the password again" placeholderTextColor={PLACEHOLDER_COLOR} style={inputStyle} />
            </Field>
          </>
        ) : (
          <>
            <Field label="Email">
              <TextInput accessibilityLabel="Email" autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress"
                value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={PLACEHOLDER_COLOR} style={inputStyle} />
            </Field>
            <Field label="Password">
              <TextInput accessibilityLabel="Password" autoCapitalize="none" autoComplete="current-password" textContentType="password" secureTextEntry
                value={password} onChangeText={setPassword} placeholder="Your password" placeholderTextColor={PLACEHOLDER_COLOR} style={inputStyle} />
            </Field>
          </>
        )}
        {errorMessage && <ErrorState title={creating ? 'Account could not be created' : 'Could not sign in'} message={errorMessage} />}
        {statusMessage && <ThemedText accessibilityRole="alert">{statusMessage}</ThemedText>}
        {!configured && <ErrorState title="KlassMate needs Supabase setup" message={new SupabaseSetupError().message} />}
        <Button accessibilityLabel={creating ? 'Create learner account' : 'Sign in'} disabled={busy || !configured || (creating && (levelsQuery.isPending || !levelsQuery.data?.length))}
          onPress={() => void submit()}>{busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'}</Button>
        <Button variant="link" accessibilityLabel={creating ? 'Switch to sign in' : 'Switch to account creation'} onPress={toggleMode}>
          {creating ? 'Already have an account? Sign in' : 'New learner? Create an account'}
        </Button>
      </View>
      </ScrollView>
    </Screen>
  );

}
const styles = StyleSheet.create({
  authScroll: { flexGrow: 1, justifyContent: 'center', paddingVertical: Spacing.four },
  form: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: Spacing.three },
  heading: { gap: Spacing.one, marginBottom: Spacing.one },
  field: { gap: Spacing.two },
  input: { minHeight: 52, borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, fontSize: 16, fontWeight: '400', textAlign: 'left' },
  levelList: { gap: Spacing.two },
});

const PLACEHOLDER_COLOR = '#808B94';
