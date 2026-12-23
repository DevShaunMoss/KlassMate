import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { ProgressBar } from '@/components/learner/progress-bar';
import { SubjectPicker } from '@/components/learner/subject-picker';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Spacing } from '@/constants/theme';
import { getLearnerProfile, getTopics, type Lesson, type Topic } from '@/lib/queries';

const emptyTopics: Topic[] = [];

function findContinueLesson(topics: Topic[]) {
 const all = topics.flatMap((topic) => topic.lessons.filter((lesson) => !lesson.isLocked).map((lesson) => ({ lesson, topic })));
 return all.filter(({ lesson }) => lesson.status === 'In progress')
  .sort((a, b) => (b.lesson.lastActivityAt ?? '').localeCompare(a.lesson.lastActivityAt ?? ''))[0]
  ?? all.find(({ lesson }) => lesson.status !== 'Completed') ?? null;
}

function ContinueCard({ lesson, topic }: { lesson: Lesson | null; topic: Topic | null }) {
 return <ThemedView type="backgroundElement" style={styles.continueCard}>
  <ThemedText type="smallBold" themeColor="textSecondary">Continue learning</ThemedText>
  {lesson && topic ? <>
   <ThemedText style={styles.lessonTitle}>{lesson.title}</ThemedText>
   <ThemedText themeColor="textSecondary">{topic.title} · Lesson {lesson.lessonNumber} of {topic.totalLessons}</ThemedText>
   <ProgressBar value={topic.percentComplete} label={topic.title + ' completion'} />
   <Button accessibilityLabel={'Continue lesson ' + lesson.lessonNumber + ': ' + lesson.title}
    onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: lesson.id, topicTitle: topic.title } })}>Continue lesson</Button>
  </> : <>
   <ThemedText themeColor="textSecondary">{topic?.lessons.some((item) => item.isLocked) ? 'More lessons need access enabled before they can be opened.' : topic ? 'All available lessons are complete.' : 'Choose a topic to begin learning.'}</ThemedText>
   {topic?.lessons.some((item) => item.isLocked) ? <Button accessibilityLabel="Open Account for subscription details" onPress={() => router.push('/(tabs)/account')}>Open Account</Button> : null}
  </>}
 </ThemedView>;
}

function ProgressOverview({ topics }: { topics: Topic[] }) {
 const completed = topics.reduce((sum, topic) => sum + topic.completedLessons, 0);
 const total = topics.reduce((sum, topic) => sum + topic.totalLessons, 0);
 const percent = total ? Math.round(completed / total * 100) : 0;
 return <View style={styles.overview}>
  <View style={styles.overviewHeading}>
   <ThemedText type="smallBold">Your progress</ThemedText>
   <ThemedText type="smallBold" themeColor="textSecondary">{completed} of {total} lessons complete</ThemedText>
  </View>
  <ProgressBar value={percent} label="Overall lesson completion" showPercent={false} />
 </View>;
}

function TopicRow({ topic }: { topic: Topic }) {
 const status = topic.totalLessons > 0 && topic.completedLessons === topic.totalLessons
  ? 'Completed' : topic.completedLessons > 0 || topic.lessons.some((lesson) => lesson.status === 'In progress') ? 'In progress' : 'Not started';
 const statusColor = status === 'Completed' ? Colors.light.success : status === 'In progress' ? Colors.light.primary : Colors.light.textSecondary;
 return <Pressable accessibilityRole="button" accessibilityLabel={topic.title + ', ' + status + ', ' + topic.completedLessons + ' of ' + topic.totalLessons + ' lessons complete'}
   onPress={() => router.push({ pathname: '/topic/[id]', params: { id: topic.id } })}
   style={({ pressed }) => [styles.topicRow, pressed && styles.pressed]}>
  <View style={styles.topicHeading}>
   <ThemedText type="smallBold" style={styles.topicTitle}>{topic.title}</ThemedText>
   <ThemedText type="smallBold" style={{ color: statusColor }}>{status}</ThemedText>
  </View>
  <View style={styles.topicDetails}>
   <ThemedText type="small" themeColor="textSecondary">{topic.completedLessons} of {topic.totalLessons} lessons · {topic.percentComplete}%</ThemedText>
   <ThemedText type="smallBold" themeColor="textSecondary">›</ThemedText>
  </View>
  <ProgressBar value={topic.percentComplete} label={topic.title + ' completion'} showPercent={false} />
 </Pressable>;
}

export default function LearnScreen() {
 const profileQuery = useQuery({ queryKey: ['learner-profile'], queryFn: getLearnerProfile });
 const topicsQuery = useQuery({ queryKey: ['topics'], queryFn: getTopics });
 const [subjectId, setSubjectId] = useState<string | null>(null);
 const topics = topicsQuery.data ?? emptyTopics;
 const subjects = useMemo(() => [...new Map(topics.map((topic) => [topic.subjectId, { id: topic.subjectId, title: topic.subjectTitle }])).values()], [topics]);
 const activeSubject = subjects.some((subject) => subject.id === subjectId) ? subjectId : subjects[0]?.id ?? null;
 const filteredTopics = topics.filter((topic) => !activeSubject || topic.subjectId === activeSubject);
 const subjectTitle = subjects.find((subject) => subject.id === activeSubject)?.title ?? 'Choose a subject';

 if (topicsQuery.isPending || profileQuery.isPending) return <Screen title="Learn"><LoadingState message="Loading your lessons…" /></Screen>;
 if (topicsQuery.isError || profileQuery.isError) return <Screen title="Learn"><ErrorState message={topicsQuery.error?.message ?? profileQuery.error?.message} /><Button accessibilityLabel="Try loading lessons again" onPress={() => { void Promise.all([topicsQuery.refetch(), profileQuery.refetch()]); }}>Try again</Button></Screen>;
 if (!topics.length) return <Screen title="Learn"><EmptyState message="Published Form 1 topics will appear here when ready." /></Screen>;
 const continuation = findContinueLesson(filteredTopics);
 return <Screen scroll={false}>
  <FlatList data={filteredTopics} keyExtractor={(item) => item.id} renderItem={({ item }) => <TopicRow topic={item} />}
   ListHeaderComponent={<View style={styles.listHeader}>
    <View style={styles.greeting}>
     <ThemedText type="title" style={styles.greetingTitle}>Welcome back, {profileQuery.data.username}</ThemedText>
     <ThemedText themeColor="textSecondary">{profileQuery.data.levelName} · {subjectTitle}</ThemedText>
    </View>
    <ThemedText type="smallBold">Choose a Form 1 subject</ThemedText>
    <SubjectPicker subjects={subjects} selected={activeSubject} onSelect={setSubjectId} />
    <ContinueCard lesson={continuation?.lesson ?? null} topic={continuation?.topic ?? filteredTopics[0] ?? null} />
    <ProgressOverview topics={filteredTopics} />
    <ThemedText type="smallBold">Topics</ThemedText>
   </View>} ItemSeparatorComponent={Separator} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false} />
 </Screen>;
}

function Separator() { return <View style={styles.separator} />; }

const styles = StyleSheet.create({
 listHeader: { gap: Spacing.three, paddingTop: Spacing.three, paddingBottom: Spacing.three },
 greeting: { gap: Spacing.one },
 greetingTitle: { fontSize: 28, lineHeight: 36, fontWeight: '700' },
 continueCard: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.two },
 lessonTitle: { fontSize: 20, lineHeight: 28, fontWeight: '700' },
 overview: { gap: Spacing.two, paddingVertical: Spacing.one },
 overviewHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.one },
 listContent: { paddingBottom: Spacing.five },
 topicRow: { minHeight: 72, gap: Spacing.two, paddingVertical: Spacing.two },
 topicHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
 topicTitle: { flex: 1 },
 topicDetails: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
 separator: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.light.border },
 pressed: { opacity: 0.72 },
 subjectList: { gap: Spacing.two },
});
