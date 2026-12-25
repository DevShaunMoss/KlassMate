import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/learner/button';
import { Avatar } from '@/components/learner/avatar';
import { ErrorState, LoadingState } from '@/components/learner/data-states';
import { MathText } from '@/components/learner/math-text';
import { Screen } from '@/components/learner/screen';
import { Panel, Row, SectionHeading, Segments, ui } from '@/components/learner/ui';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useLearner } from '@/hooks/learner-provider';
import { useLearnerQuery } from '@/hooks/use-learner-query';
import { getLearnerProfile, getSubscription } from '@/lib/queries';
import { subscriptionPresentation } from '@/lib/subscription-logic';
export default function AccountScreen() {
 const t = useTheme(), { user, preferences, setPreferences, preferenceError } = useLearner();
 const [open, setOpen] = useState<string | null>(null);
 const profile = useLearnerQuery('learner-profile', getLearnerProfile), subscription = useLearnerQuery('subscription', getSubscription);
 const name = user?.user_metadata.display_name || profile.data?.username || 'Learner', plan = subscriptionPresentation(subscription.data);
 const toggle = (key: string) => setOpen(open === key ? null : key);
 const label = (value: string) => value[0].toUpperCase() + value.slice(1);
 return <Screen brand level={profile.data?.levelName} tabScreen>
  <ThemedText type="title">My account</ThemedText>
  {profile.isPending ? <LoadingState /> : profile.isError ? <><ErrorState message={profile.error.message} /><Button accessibilityLabel="Reload profile" onPress={() => profile.refetch()}>Try again</Button></> : <Panel><Row leading={<Avatar name={name} value={user?.user_metadata.profile_icon} />} title={name} subtitle={user?.email || 'Email unavailable'} onPress={() => router.push('/account/profile')} border={false} /></Panel>}
  <SectionHeading>Subscription</SectionHeading>
  {subscription.isPending ? <LoadingState /> : subscription.isError ? <><ErrorState message="Subscription status could not be loaded." /><Button variant="secondary" accessibilityLabel="Reload subscription" onPress={() => subscription.refetch()}>Try again</Button></> : <Panel><Row icon="badge" title={plan.plan} trailing={<ThemedText style={{ fontSize: 11, fontWeight: '600', color: t.primaryPressed, backgroundColor: t.primaryLight, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 }}>{plan.label}</ThemedText>} onPress={() => router.push('/account/subscription')} border={false} /></Panel>}
  <SectionHeading>Settings</SectionHeading><Panel>
   <Row title="Appearance" icon="appearance" trailing={<ThemedText type="small" themeColor="textSecondary">{label(preferences.appearance)}</ThemedText>} expanded={open === 'appearance'} onPress={() => toggle('appearance')} />
   {open === 'appearance' && <View style={ui.inset}><Segments options={[{ value: 'system', label: 'System', icon: 'phone' }, { value: 'light', label: 'Light', icon: 'sun' }, { value: 'dark', label: 'Dark', icon: 'moon' }]} value={preferences.appearance} onChange={appearance => setPreferences({ appearance })} /></View>}
   <Row title="Reading size" icon="type" trailing={<ThemedText type="small" themeColor="textSecondary">{label(preferences.readingSize)}</ThemedText>} expanded={open === 'reading'} onPress={() => toggle('reading')} />
   {open === 'reading' && <View style={ui.inset}><Segments options={[{ value: 'standard', label: 'Standard' }, { value: 'large', label: 'Large' }, { value: 'larger', label: 'Larger' }]} value={preferences.readingSize} onChange={readingSize => setPreferences({ readingSize })} /><Panel soft><View style={{ padding: 12 }}><MathText>A fair test changes one factor at a time.</MathText></View></Panel></View>}
   <Row title="Subject layout" icon="grid" trailing={<ThemedText type="small" themeColor="textSecondary">{label(preferences.layout)}</ThemedText>} expanded={open === 'layout'} onPress={() => toggle('layout')} border={open === 'layout'} />
   {open === 'layout' && <View style={ui.inset}><Segments options={[{ value: 'grid', label: 'Grid', icon: 'grid' }, { value: 'list', label: 'List', icon: 'list' }]} value={preferences.layout} onChange={layout => setPreferences({ layout })} /><ThemedText type="small" themeColor="textSecondary">See this layout in Learn.</ThemedText></View>}
  </Panel>
  {preferenceError && <ErrorState title="Settings could not be saved" message={preferenceError} />}
  <Panel><Row title="Help & support" icon="help" onPress={() => router.push('/account/help')} border={false} /></Panel>
  <Button variant="secondary" icon="logout" accessibilityLabel="Log out" onPress={() => router.push('/account/logout')}>Log out</Button>
 </Screen>;
}
