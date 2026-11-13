import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/learner/button';
import { ErrorState } from '@/components/learner/data-states';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getOptionalSupabase, getSupabase, SupabaseSetupError } from '@/lib/supabase';

export default function AuthScreen() {
  const theme = useTheme();
  const configured = getOptionalSupabase() !== null;
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function submit() {
    setErrorMessage(null);
    setStatusMessage(null);
    if (!email.trim() || password.length < 6) {
      setErrorMessage('Enter your email and a password with at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      const client = getSupabase();
      if (creatingAccount) {
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) {
          throw error;
        }
        if (data.session) {
          router.replace('/(tabs)');
        } else {
          setCreatingAccount(false);
          setStatusMessage('Check your email to confirm your account, then sign in.');
        }
      } else {
        const { error } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          throw error;
        }
        router.replace('/(tabs)');
      }
    } catch (caught) {
      setErrorMessage(caught instanceof Error ? caught.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function toggleMode() {
    setCreatingAccount((current) => !current);
    setErrorMessage(null);
    setStatusMessage(null);
  }

  return (
    <Screen title="KlassMate" subtitle="Form 1 Mathematics">
      <View style={styles.form}>
        <ThemedText>
          {creatingAccount ? 'Create a learner account to save your progress.' : 'Sign in to continue learning.'}
        </ThemedText>

        <View style={styles.field}>
          <ThemedText type="smallBold">Email</ThemedText>
          <TextInput
            accessibilityLabel="Email address"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={theme.textSecondary}
            style={[
              styles.input,
              {
                color: theme.text,
                backgroundColor: theme.backgroundElement,
                borderColor: theme.backgroundSelected,
              },
            ]}
          />
        </View>

        <View style={styles.field}>
          <ThemedText type="smallBold">Password</ThemedText>
          <TextInput
            accessibilityLabel="Password"
            autoCapitalize="none"
            autoComplete={creatingAccount ? 'new-password' : 'current-password'}
            textContentType={creatingAccount ? 'newPassword' : 'password'}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholder="At least 6 characters"
            placeholderTextColor={theme.textSecondary}
            style={[
              styles.input,
              {
                color: theme.text,
                backgroundColor: theme.backgroundElement,
                borderColor: theme.backgroundSelected,
              },
            ]}
          />
        </View>

        {errorMessage && <ErrorState message={errorMessage} />}
        {statusMessage && <ThemedText accessibilityRole="alert">{statusMessage}</ThemedText>}
        {!configured && <ErrorState message={new SupabaseSetupError().message} />}

        <Button
          accessibilityLabel={creatingAccount ? 'Create learner account' : 'Sign in'}
          disabled={busy || !configured}
          onPress={() => void submit()}>
          {busy ? 'Please wait…' : creatingAccount ? 'Create account' : 'Sign in'}
        </Button>
        <Button
          variant="link"
          accessibilityLabel={creatingAccount ? 'Switch to sign in' : 'Switch to account creation'}
          onPress={toggleMode}>
          {creatingAccount ? 'Already have an account? Sign in' : 'New learner? Create an account'}
        </Button>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: Spacing.three,
  },
  field: {
    gap: Spacing.two,
  },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
});
