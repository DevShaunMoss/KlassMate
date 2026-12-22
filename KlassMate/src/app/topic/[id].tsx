import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { ProgressBar } from '@/components/learner/progress-bar';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Spacing } from '@/constants/theme';
import { getTopic, type Lesson, type Topic } from '@/lib/queries';

function statusText(lesson: Lesson) { return lesson.isLocked ? 'Locked' : lesson.status; }
function continueLesson(topic: Topic) {
 return topic.lessons.filter((lesson) => lesson.status === 'In progress')
  .sort((a, b) => (b.lastActivityAt ?? '').localeCompare(a.lastActivityAt ?? ''))[0]
  ?? topic.lessons.find((lesson) => lesson.status !== 'Completed')
  ?? topic.lessons.find((lesson) => lesson.isLocked && lesson.status !== 'Completed') ?? null;
}
function LessonRow({ lesson, topicTitle }: { lesson: Lesson; topicTitle: string }) {
 const statusColor = lesson.status === 'Completed' ? Colors.light.success : lesson.isLocked ? Colors.light.warning : lesson.status === 'In progress' ? Colors.light.primary : Colors.light.textSecondary;
 return <Pressable accessibilityRole="button" accessibilityLabel={'Lesson ' + lesson.lessonNumber + ': ' + lesson.title + ', ' + statusText(lesson)}
   onPress={() => lesson.isLocked ? router.push('/(tabs)/account') : router.push({ pathname: '/lesson/[id]', params: { id: lesson.id, topicTitle } })}
   style={({ pressed }) => [styles.lessonRow, pressed && styles.pressed]}>
  <View style={styles.lessonCopy}><ThemedText type="smallBold">Lesson {lesson.lessonNumber}: {lesson.title}</ThemedText>
   <ThemedText type="smallBold" style={{ color: statusColor }}>{statusText(lesson)}</ThemedText></View>
 </Pressable>;
}
export default function TopicScreen() {
 const params = useLocalSearchParams<{ id: string }>();
 const id = Array.isArray(params.id) ? params.id[0] ?? '' : params.id ?? '';
 const query = useQuery({ queryKey: ['topic', id], queryFn: () => getTopic(id), enabled: !!id });
 if (!id) return <Screen back><EmptyState message="This topic link is missing its ID." /></Screen>;
 if (query.isPending) return <Screen title="Topic" back><LoadingState message="Loading topic…" /></Screen>;
 if (query.isError) return <Screen title="Topic" back><ErrorState message={query.error.message} /><Button accessibilityLabel="Try loading topic again" onPress={() => query.refetch()}>Try again</Button></Screen>;
 if (!query.data) return <Screen title="Topic" back><EmptyState message="This topic is not available for your selected grade or form." /></Screen>;
 const topic = query.data;
 const next = continueLesson(topic);
 return <Screen title={topic.title} subtitle={topic.totalLessons + ' lessons · ' + topic.percentComplete + '% complete'} back scroll={false}>
  <FlatList data={topic.lessons} keyExtractor={(lesson) => lesson.id} renderItem={({ item }) => <LessonRow lesson={item} topicTitle={topic.title} />}
   ItemSeparatorComponent={Separator} ListHeaderComponent={<View style={styles.header}><ProgressBar value={topic.percentComplete} label={topic.title + ' completion'} /></View>}
   ListEmptyComponent={<ThemedView type="backgroundElement" style={styles.empty}><EmptyState message="No published lessons are available in this topic yet." /></ThemedView>}
   ListFooterComponent={<View style={styles.footer}>
    {topic.lessons.some((lesson) => lesson.isLocked) ? <ThemedText type="small" themeColor="textSecondary">Locked lessons require an active subscription.</ThemedText> : null}
    {next ? <Button accessibilityLabel={'Continue lesson ' + next.lessonNumber} onPress={() => next.isLocked ? router.push('/(tabs)/account') : router.push({ pathname: '/lesson/[id]', params: { id: next.id, topicTitle: topic.title } })}>Continue lesson {next.lessonNumber}</Button> : null}
   </View>} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false} />
 </Screen>;
}
function Separator() { return <View style={styles.separator} />; }
const styles = StyleSheet.create({ header: { paddingBottom: Spacing.three }, list: { paddingBottom: Spacing.five },
 lessonRow: { minHeight: 64, justifyContent: 'center', paddingVertical: Spacing.two }, lessonCopy: { gap: Spacing.one },
 separator: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.light.border }, footer: { gap: Spacing.three, paddingTop: Spacing.four }, empty: { padding: Spacing.three, borderRadius: Spacing.three }, pressed: { opacity: 0.72 } });
