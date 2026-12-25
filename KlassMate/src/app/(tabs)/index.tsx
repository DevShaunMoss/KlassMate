import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { Screen } from '@/components/learner/screen';
import { Icon, subjectIcon } from '@/components/learner/icon';
import { ui } from '@/components/learner/ui';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useLearner } from '@/hooks/learner-provider';
import { useLearnerQuery } from '@/hooks/use-learner-query';
import { getLearnerProfile, getTopics } from '@/lib/queries';
import { subjectsFromTopics, subjectState } from '@/lib/design-logic';
export default function LearnScreen() {
  const t = useTheme(); const { width, fontScale } = useWindowDimensions();
  const { user, preferences, setPreferences } = useLearner();
  const profile = useLearnerQuery('learner-profile', getLearnerProfile), query = useLearnerQuery('topics', getTopics);
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const topics = query.data ?? []; const subjects = subjectsFromTopics(topics);
  const returning = topics.some(topic => topic.lessons.some(l => l.lastActivityAt || l.completedAt));
  const name = user?.user_metadata.display_name?.trim() || profile.data?.username || 'learner';
  const grid = preferences.layout === 'grid'; const gap = width <= 365 ? 8 : 11;
  return <Screen brand level={profile.data?.levelName} tabScreen>
    {query.isPending || profile.isPending ? <LoadingState message="Loading your subjects…" /> : query.isError || profile.isError ? <><ErrorState message={query.error?.message ?? profile.error?.message} /><Button accessibilityLabel="Reload subjects" onPress={() => { void query.refetch(); void profile.refetch(); }}>Try again</Button></> : <>
      <View style={{ paddingTop: 3, paddingBottom: 6, gap: 6 }}><ThemedText type="title" style={{ fontSize: width <= 365 ? 23 : 25 }}>{returning ? 'Welcome back, ' : 'Hi, '}{name}</ThemedText><ThemedText style={{ fontSize: 14, color: t.textSecondary }}>What would you like to learn today?</ThemedText></View>
      <View style={[ui.line, { justifyContent: 'space-between', marginBottom: -8 }]}><ThemedText type="subtitle" style={{ fontSize: 18 }}>My subjects</ThemedText><Pressable accessibilityRole="button" accessibilityLabel={`Show subjects as ${grid ? 'list' : 'grid'}`} onPress={() => setPreferences({ layout: grid ? 'list' : 'grid' })} style={[ui.line, { minHeight: 44, minWidth: 60, justifyContent: 'flex-end', gap: 6 }]}><Icon name={grid ? 'list' : 'grid'} size={18} /><ThemedText type="smallBold" style={{ fontSize: 13, color: t.primaryPressed }}>{grid ? 'List' : 'Grid'}</ThemedText></Pressable></View>
      {!subjects.length && <EmptyState message="Published subjects for your level will appear here when ready." />}
      <View onLayout={e => setMeasuredWidth(e.nativeEvent.layout.width)} style={{ flexDirection: grid ? 'row' : 'column', flexWrap: grid ? 'wrap' : 'nowrap', gap }}>
        {subjects.map((subject, index) => {
          const state = subjectState(topics.filter(topic => topic.subjectId === subject.id));
          const columns = fontScale > 1.3 ? 2 : subjects.length >= 3 && index < 3 ? 3 : subjects.length === 1 ? 1 : 2;
          const boxWidth = measuredWidth ? (measuredWidth - gap * (columns - 1)) / columns : undefined;
          return <Pressable key={subject.id} accessibilityRole="button" accessibilityLabel={`${subject.title}${state ? `, ${state}` : ''}`} onPress={() => router.push({ pathname: '/subject/[id]', params: { id: subject.id } })}
            style={({ pressed }) => [{ width: grid ? boxWidth : '100%', minHeight: grid ? width <= 365 ? 118 : 130 : 64, paddingHorizontal: grid ? 3 : 14, paddingVertical: 12, borderWidth: 1, borderRadius: 13, borderColor: state ? t.activeBorder : t.border, backgroundColor: pressed ? t.primaryLight : state ? t.backgroundElement : t.background, alignItems: 'center', justifyContent: grid ? 'center' : undefined, flexDirection: grid ? 'column' : 'row', gap: grid ? 5 : 13 }]}>
            <View style={grid ? { height: 47, justifyContent: 'center' } : undefined}><Icon name={subjectIcon(subject.title)} size={grid ? 32 : 25} /></View>
            <ThemedText style={{ flex: grid ? undefined : 1, textAlign: grid ? 'center' : 'left', fontSize: grid ? width <= 365 ? 13 : 14 : 15, lineHeight: 19, fontWeight: '700', letterSpacing: -.3 }}>{subject.title}</ThemedText>
            <ThemedText style={{ minHeight: grid ? 18 : undefined, fontSize: 11.5, lineHeight: 16, color: t.primaryPressed }}>{state}</ThemedText>{!grid && <Icon name="forward" size={17} />}
          </Pressable>;
        })}
      </View>
    </>}
  </Screen>;
}
