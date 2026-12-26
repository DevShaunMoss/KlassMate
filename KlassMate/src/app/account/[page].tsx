import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button } from '@/components/learner/button';
import { Avatar, avatarChoices } from '@/components/learner/avatar';
import { EmptyState, ErrorState, LoadingState, SuccessState } from '@/components/learner/data-states';
import { Field } from '@/components/learner/field';
import { Screen, goBack } from '@/components/learner/screen';
import { Icon } from '@/components/learner/icon';
import { Panel, Row, SectionHeading, ui } from '@/components/learner/ui';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { saveProfile, useLearner } from '@/hooks/learner-provider';
import { useLearnerQuery } from '@/hooks/use-learner-query';
import { getLearnerProfile, getSubscription } from '@/lib/queries';
import { subscriptionPresentation } from '@/lib/subscription-logic';
import { validateDisplayName } from '@/lib/preferences';
import { getSupabase } from '@/lib/supabase';
export default function AccountPage() {
 const { page = '', expand } = useLocalSearchParams<{ page: string; expand?: string }>();
 if (page === 'profile') return <Profile />;
 if (page === 'subscription') return <Subscription />;
 if (page === 'help') return <Help initial={expand} />;
 if (page === 'logout') return <Logout />;
 return <Screen title="Account" back><EmptyState message="This page could not be found." /></Screen>;
}
function Profile() {
 const t = useTheme(), { user } = useLearner(); const profile = useLearnerQuery('learner-profile', getLearnerProfile);
 const [draft, setDraft] = useState<string | null>(null), [avatar, setAvatar] = useState(user?.user_metadata.profile_icon || 'initial');
 const [choosing, setChoosing] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), [saved, setSaved] = useState(false);
 const guard = useRef(false), name = draft ?? user?.user_metadata.display_name ?? profile.data?.username ?? '';
 async function save() { if (guard.current) return; const invalid = validateDisplayName(name); setError(invalid); setSaved(false); if (invalid) return; guard.current = true; setBusy(true); try { await saveProfile(name, avatar); setSaved(true); } catch { setError('Changes could not be saved. Check your connection and try again.'); } finally { setBusy(false); guard.current = false; } }
 return <Screen title="Learner profile" back><SectionHeading>Profile icon</SectionHeading><Pressable accessibilityRole="button" accessibilityLabel="Choose profile icon" accessibilityState={{ expanded: choosing }} onPress={() => setChoosing(!choosing)} style={{ alignSelf: 'center', padding: 5 }}><Avatar name={name} value={avatar} size={74} /><View style={{ position: 'absolute', right: 0, bottom: 0, backgroundColor: t.background, borderRadius: 15, padding: 6, borderWidth: 1, borderColor: t.border }}><Icon name="edit" size={16} /></View></Pressable>
  {choosing && <View style={[ui.line, { justifyContent: 'center', flexWrap: 'wrap' }]}>{avatarChoices.map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`${value === 'initial' ? 'Your initial' : value} profile icon`} accessibilityState={{ selected: avatar === value }} onPress={() => { setAvatar(value); setSaved(false); }} style={{ padding: 3, borderWidth: 2, borderColor: avatar === value ? t.primary : 'transparent', borderRadius: 30 }}><Avatar name={name} value={value} size={44} /></Pressable>)}</View>}
  <Field label="Display name" value={name} maxLength={50} editable={!busy} onChangeText={value => { setDraft(value); setSaved(false); }} /><ThemedText type="small" themeColor="textSecondary">This is how KlassMate greets you on the home screen.</ThemedText>
  <SectionHeading>Account details</SectionHeading>{profile.isPending ? <LoadingState /> : profile.isError ? <><ErrorState message={profile.error.message} /><Button accessibilityLabel="Reload account details" onPress={() => profile.refetch()}>Try again</Button></> : <Panel><Row title="Username" subtitle={profile.data.username} /><Row title="Login email" subtitle={user?.email ?? 'Email unavailable'} /><Row title="Education level" subtitle={profile.data.levelName} border={false} /></Panel>}
  {error && <ErrorState title="Profile could not be saved" message={error} />}{saved && <SuccessState message="Your profile has been saved." />}
  <View style={ui.actions}><Button accessibilityLabel="Save changes" disabled={busy || !name.trim()} onPress={() => void save()}>{busy ? 'Saving…' : 'Save changes'}</Button><Button variant="secondary" accessibilityLabel="Cancel profile changes" disabled={busy} onPress={goBack}>Cancel</Button></View>
 </Screen>;
}
function Subscription() {
 const query = useLearnerQuery('subscription', getSubscription), profile = useLearnerQuery('learner-profile', getLearnerProfile), t = useTheme(); const plan = subscriptionPresentation(query.data);
 return <Screen title="Subscription" back>{query.isPending ? <LoadingState /> : query.isError ? <><ErrorState message={query.error.message} /><Button accessibilityLabel="Reload subscription" onPress={() => query.refetch()}>Try again</Button></> : <>
  <Panel soft><View style={ui.inset}><View style={ui.line}><Icon name="badge" size={27} /><View style={ui.flex}><ThemedText type="subtitle">{plan.plan}</ThemedText><ThemedText type="small" themeColor="textSecondary">{profile.data?.levelName ?? 'Your learner level'}</ThemedText></View><ThemedText type="smallBold" style={{ color: t.primaryPressed }}>{plan.label}</ThemedText></View></View></Panel>
  <SectionHeading>What’s included</SectionHeading><Panel><Row icon="check" title={plan.active ? `All available ${profile.data?.levelName ?? ''} lessons`.replace(/  /g, ' ') : 'All Form 1 Mathematics and free opening lessons'} /><Row icon="check" title="Lesson quizzes and answer reviews" /><Row icon="check" title="Progress tracking and question retries" border={false} /></Panel>
  <Panel><Row title={plan.active ? 'Access ends' : 'Subscription status'} subtitle={plan.active ? query.data?.active_until ? new Date(query.data.active_until).toLocaleDateString() : 'No end date set' : plan.label} /><Row title="Managed by" subtitle="KlassMate administrator" border={false} /></Panel>
  <Panel soft><View style={ui.inset}><ThemedText type="smallBold">Free access</ThemedText><ThemedText type="small" themeColor="textSecondary">All Form 1 Mathematics lessons, quizzes and practice are free. The first lesson and quiz in Physics, Biology, Chemistry and Civic Education are also free.</ThemedText>{!plan.active && <ThemedText type="small" themeColor="textSecondary">{plan.label === 'Pending' ? 'Your activation is pending. Contact your administrator for an update.' : 'Ask your administrator to activate or renew full access.'}</ThemedText>}</View></Panel>
  <View style={ui.actions}><Button accessibilityLabel="Get help with access" onPress={() => router.push({ pathname: '/account/[page]', params: { page: 'help', expand: 'access' } })}>Get help with access</Button></View>
 </>}</Screen>;
}
const helpItems = [
 { id: 'access', title: 'How do I get full access?', text: 'All Form 1 Mathematics is free. The other four subjects include a free first lesson and quiz. Ask your KlassMate administrator to activate or renew access to their remaining lessons. Give them your username and education level.' },
 { id: 'locked', title: 'Why is a lesson locked?', text: 'In Physics, Biology, Chemistry and Civic Education, lessons after the free first lesson require an active subscription. Form 1 Mathematics remains free. If you expected access, ask your administrator to check your subscription and education level.' },
 { id: 'complete', title: 'When is a lesson complete?', text: 'Finish a full lesson quiz to complete a lesson. You can review and retry missed questions afterwards. Retries do not change your original full-quiz score or add another completion.' },
 { id: 'details', title: 'Can I change my details?', text: 'You can change your display name and profile icon in Learner profile. Your username, login email and education level are read-only here. Ask your administrator if those details need attention.' },
];
function Help({ initial }: { initial?: string }) {
 const [open, setOpen] = useState(initial ?? null); const profile = useLearnerQuery('learner-profile', getLearnerProfile);
 return <Screen title="Help & support" back><SectionHeading>Common questions</SectionHeading><Panel>{helpItems.map((item, i) => <View key={item.id}><Row title={item.title} expanded={open === item.id} onPress={() => setOpen(open === item.id ? null : item.id)} border={open === item.id || i < helpItems.length - 1} />{open === item.id && <View style={ui.inset}><ThemedText type="small" themeColor="textSecondary">{item.text}</ThemedText></View>}</View>)}</Panel><SectionHeading>Need more help?</SectionHeading><ThemedText type="small" themeColor="textSecondary">Contact your KlassMate administrator with your username and a short description of the problem. Keep your password private.</ThemedText><Panel><Row title="Your username" subtitle={profile.data?.username ?? 'Available in Learner profile'} border={false} /></Panel></Screen>;
}
function Logout() {
 const { user } = useLearner(); const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null); const guard = useRef(false);
 async function logout() { if (guard.current) return; guard.current = true; setBusy(true); setError(null); try { const { error: failure } = await getSupabase().auth.signOut({ scope: 'local' }); if (failure) throw failure; } catch { setError('We could not log you out. Please check your connection and try again.'); } finally { guard.current = false; setBusy(false); } }
 return <Screen title="Log out" back><View style={{ flex: 1, justifyContent: 'center', gap: 17, paddingBottom: 90 }}><ThemedText type="title">Log out of KlassMate?</ThemedText><ThemedText themeColor="textSecondary">You’re signed in as {user?.email ?? 'your learner account'}. You can return to your lessons when you log in again.</ThemedText>{error && <ErrorState message={error} />}<Button accessibilityLabel="Confirm log out" disabled={busy} onPress={() => void logout()}>{busy ? 'Logging out…' : 'Log out'}</Button><Button variant="secondary" accessibilityLabel="Cancel logout" disabled={busy} onPress={goBack}>Cancel</Button></View></Screen>;
}
