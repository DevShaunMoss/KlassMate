import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { BackHandler, ScrollView, View, useWindowDimensions } from 'react-native';
import { Button } from '@/components/learner/button';
import { ErrorState, LoadingState } from '@/components/learner/data-states';
import { Field } from '@/components/learner/field';
import { Screen } from '@/components/learner/screen';
import { Brand, IconButton, ui } from '@/components/learner/ui';
import { Icon } from '@/components/learner/icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { createEmailPasswordRequest, createRegistrationRequest, registrationFailure, safeAuthError, validateEmail, validatePasswordPair, validateUsername } from '@/lib/auth-logic';
import { getAvailableEducationLevels } from '@/lib/queries';
import type { EducationLevelCode } from '@/lib/database.types';
import { getOptionalSupabase, getSupabase, SupabaseSetupError } from '@/lib/supabase';
export default function AuthScreen() {
  const t = useTheme(); const { width } = useWindowDimensions(); const submitting = useRef(false);
  const configured = getOptionalSupabase() !== null;
  const [creating, setCreating] = useState(false), [email, setEmail] = useState(''), [username, setUsername] = useState('');
  const [password, setPassword] = useState(''), [confirmation, setConfirmation] = useState('');
  const [level, setLevel] = useState<EducationLevelCode | null>(null), [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null), [status, setStatus] = useState<string | null>(null);
  const levels = useQuery({ queryKey: ['available-education-levels'], queryFn: getAvailableEducationLevels, enabled: creating && configured });
  const chosenLevel = level ?? (levels.data?.length === 1 ? levels.data[0].code : null);
  function mode(value: boolean) { if (busy) return; setCreating(value); setError(null); setStatus(null); setPassword(''); setConfirmation(''); }
  useFocusEffect(useCallback(() => {
    if (!creating) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!busy) { setCreating(false); setError(null); setStatus(null); setPassword(''); setConfirmation(''); }
      return true;
    });
    return () => subscription.remove();
  }, [creating, busy]));
  async function submit() {
    if (submitting.current) return;
    setError(null); setStatus(null);
    const validation = validateEmail(email) || (creating ? validateUsername(username) || validatePasswordPair(password, confirmation) || (!chosenLevel || !levels.data?.some(l => l.code === chosenLevel) ? 'Choose an available education level.' : null) : !password ? 'Enter your password.' : null);
    if (validation) { setError(validation); return; }
    if (!configured) { setError(new SupabaseSetupError().message); return; }
    submitting.current = true; setBusy(true);
    try {
      if (creating) {
        const { data, error: failure } = await getSupabase().auth.signUp(createRegistrationRequest({ email, password, username, educationLevelCode: chosenLevel! }));
        if (failure) { setError(registrationFailure(failure).message); return; }
        setPassword(''); setConfirmation('');
        if (!data.session) { setCreating(false); setStatus('Check your email for a confirmation link. After confirming, log in.'); }
      } else {
        const { error: failure } = await getSupabase().auth.signInWithPassword(createEmailPasswordRequest(email, password));
        if (failure) { setError(safeAuthError()); return; }
        setPassword('');
      }
    } catch { setError('We could not connect. Check your connection and try again.'); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <Screen scroll={false}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: creating ? 10 : 24 }}>
    <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center', paddingHorizontal: width <= 350 ? 5 : width <= 365 ? 14 : 7 }}>
      <View style={{ alignItems: 'center', minHeight: 46, justifyContent: 'center' }}><Brand large /></View>
      {creating && <View style={{ position: 'absolute', left: 0, top: 0 }}><IconButton name="back" label="Back to login" onPress={() => mode(false)} disabled={busy} /></View>}
      <View style={{ alignItems: 'center', marginTop: creating ? 17 : 30, marginBottom: creating ? 20 : 24, gap: 6 }}><ThemedText type="title" style={{ fontSize: creating ? 24 : 26, textAlign: 'center' }}>{creating ? 'Create your account' : 'Welcome back'}</ThemedText><ThemedText style={{ fontSize: 14, color: t.textSecondary }}>{creating ? 'Set up your learner profile.' : 'Log in to continue learning.'}</ThemedText></View>
      <View style={{ gap: creating ? 12 : 17 }}>
        {creating && <Field label="Username" icon="user" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} autoComplete="username-new" editable={!busy} />}
        <Field label="Email address" icon="mail" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" editable={!busy} />
        <Field label="Password" icon="lock" password value={password} onChangeText={setPassword} autoCapitalize="none" autoComplete={creating ? 'new-password' : 'current-password'} editable={!busy} onSubmitEditing={() => { if (!creating) void submit(); }} />
        {creating && <Field label="Confirm password" icon="lock" password value={confirmation} onChangeText={setConfirmation} autoCapitalize="none" autoComplete="new-password" editable={!busy} />}
      </View>
      {creating && <View style={{ marginTop: 15, gap: 8 }}>
        {levels.isPending && <LoadingState message="Loading education levels…" />}
        {levels.isError && <><ErrorState message="Education levels could not be loaded." /><Button variant="secondary" accessibilityLabel="Reload education levels" onPress={() => void levels.refetch()}>Try again</Button></>}
        {levels.data?.map(l => <Button key={l.code} accessibilityLabel={`Select ${l.name}`} variant="secondary" onPress={() => setLevel(l.code)} style={{ backgroundColor: l.code === chosenLevel ? t.backgroundElement : t.background }}><View style={ui.line}><Icon name="graduation" /><ThemedText type="smallBold">{l.name}</ThemedText>{l.code === chosenLevel && <Icon name="check" size={18} />}</View></Button>)}
        {levels.data?.length === 0 && <ThemedText type="small">Registration opens when an education level is available.</ThemedText>}
      </View>}
      {error && <View style={{ marginTop: 12 }}><ErrorState title={creating ? 'Account could not be created' : 'Could not log in'} message={error} /></View>}
      {status && <ThemedText accessibilityRole="alert" style={{ marginTop: 12, color: t.primaryPressed }}>{status}</ThemedText>}
      {!configured && <ErrorState title="Connection setup required" message={new SupabaseSetupError().message} />}
      <Button accessibilityLabel={creating ? 'Create account' : 'Log in'} disabled={busy || !configured || (creating && !chosenLevel)} onPress={() => void submit()} icon={creating ? 'check' : 'forward'} style={{ marginTop: creating ? 16 : 23 }}>{busy ? 'Please wait…' : creating ? 'Create account' : 'Log in'}</Button>
      <View style={[ui.line, { justifyContent: 'center', flexWrap: 'wrap', gap: 2, marginTop: 13 }]}><ThemedText style={{ fontSize: 14, color: t.textSecondary }}>{creating ? 'Already have an account?' : 'New to KlassMate?'}</ThemedText><Button variant="link" accessibilityLabel={creating ? 'Back to login' : 'Sign up'} disabled={busy} onPress={() => mode(!creating)}>{creating ? 'Log in' : 'Sign up'}</Button></View>
    </View>
  </ScrollView></Screen>;
}
