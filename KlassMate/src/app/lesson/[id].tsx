import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { MathText } from '@/components/learner/math-text';
import { ProgressBar } from '@/components/learner/progress-bar';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Spacing } from '@/constants/theme';
import { getLessonContent, getLessonAssessments, markLessonInProgress, startQuizAttempt } from '@/lib/queries';

type SectionLayout = { y: number; height: number };

export default function LessonScreen() {
 const params = useLocalSearchParams<{ id: string; topicTitle?: string }>();
 const lessonId = Array.isArray(params.id) ? params.id[0] ?? '' : params.id ?? '';
 const topicTitle = Array.isArray(params.topicTitle) ? params.topicTitle[0] : params.topicTitle;
 const client = useQueryClient();
 const contentQuery = useQuery({ queryKey: ['lesson-content', lessonId], queryFn: () => getLessonContent(lessonId), enabled: !!lessonId });
 const assessments = useQuery({ queryKey: ['lesson-assessments', lessonId], queryFn: () => getLessonAssessments(lessonId), enabled: !!lessonId, staleTime: 0 });
 const fullResult = assessments.data?.find((attempt) => !attempt.is_retry && attempt.status === 'completed');
 const retryResult = assessments.data?.find((attempt) => attempt.is_retry && attempt.status === 'completed');
 const unfinished = assessments.data?.find((attempt) => !attempt.is_retry && attempt.status === 'in_progress');
 const markedId = useRef('');
 const [notesLayout, setNotesLayout] = useState<SectionLayout | null>(null);
 const [viewportHeight, setViewportHeight] = useState(0);
 const [readingPercent, setReadingPercent] = useState(0);
 const activity = useMutation({ mutationFn: markLessonInProgress });
 const markActivity = activity.mutate;
 const startQuiz = useMutation({ mutationFn: () => startQuizAttempt(lessonId) });

 const availableId = contentQuery.data?.kind === 'available' ? contentQuery.data.lesson.id : '';
 useEffect(() => {
  if (availableId && markedId.current !== availableId) {
   markedId.current = availableId;
   markActivity(availableId, { onSuccess: () => { void client.invalidateQueries({ queryKey: ['topics'] }); } });
  }
 }, [availableId, markActivity, client]);

 const updateReadingProgress = useCallback((scrollY: number, notes: SectionLayout | null, viewport: number) => {
  if (!notes || viewport <= 0) return;
  const notesEndOffset = Math.max(0, notes.y + notes.height - viewport);
  const percent = notesEndOffset === 0 ? (scrollY > 0 ? 100 : 0) : Math.min(100, Math.max(0, (scrollY / notesEndOffset) * 100));
  setReadingPercent(Math.round(percent));
 }, []);
 const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
  updateReadingProgress(event.nativeEvent.contentOffset.y, notesLayout, viewportHeight);
 }, [notesLayout, updateReadingProgress, viewportHeight]);
 const handleNotesLayout = useCallback((event: LayoutChangeEvent) => {
  const { y, height } = event.nativeEvent.layout;
  const layout = { y, height };
  setNotesLayout(layout);
  updateReadingProgress(0, layout, viewportHeight);
 }, [updateReadingProgress, viewportHeight]);
 const handleViewportLayout = useCallback((event: LayoutChangeEvent) => {
  const height = event.nativeEvent.layout.height;
  setViewportHeight(height);
  updateReadingProgress(0, notesLayout, height);
 }, [notesLayout, updateReadingProgress]);

 const readingIndicator = <View style={styles.readingIndicator}>
  <View style={styles.readingLabel}><ThemedText type="smallBold">Notes reading progress</ThemedText>
   <ThemedText type="small" themeColor="textSecondary">{readingPercent}%</ThemedText></View>
  <ProgressBar value={readingPercent} label="Lesson notes reading progress" showPercent={false} />
 </View>;

 if (!lessonId) return <Screen><EmptyState message="This lesson link is missing its ID." /></Screen>;
 if (contentQuery.isPending) return <Screen title="Lesson" back><LoadingState message="Loading lesson…" /></Screen>;
 if (contentQuery.isError) return <Screen title="Lesson" back><ErrorState message={contentQuery.error.message} /><Button accessibilityLabel="Try loading this lesson again" onPress={() => contentQuery.refetch()}>Try again</Button></Screen>;
 const result = contentQuery.data;
 if (result.kind === 'not_found') return <Screen title="Lesson" back><EmptyState message="This lesson is not available." /></Screen>;
 if (result.kind === 'locked') return <Screen title={result.lesson.title} subtitle={lessonSubtitle(result.lesson.lesson_number, result.lesson.title, topicTitle)} back>
  <ThemedView type="backgroundElement" style={styles.card}><ThemedText type="smallBold">Locked</ThemedText><ThemedText themeColor="textSecondary">Lesson content requires an active subscription.</ThemedText></ThemedView>
  <Button accessibilityLabel="Open Account for subscription details" onPress={() => router.push('/(tabs)/account')}>Open Account</Button>
 </Screen>;
 if (result.kind === 'unavailable') return <Screen title={result.lesson.title} subtitle={lessonSubtitle(result.lesson.lesson_number, result.lesson.title, topicTitle)} back><EmptyState message="Notes for this lesson are not available yet." /></Screen>;
 const { lesson, content } = result;
 return <Screen title={lesson.title} subtitle={lessonSubtitle(lesson.lesson_number, lesson.title, topicTitle)}
  back scrollAccessory={readingIndicator} onScroll={handleScroll} onScrollLayout={handleViewportLayout}>
  <View style={styles.notesSection} onLayout={handleNotesLayout}>
   <ThemedText type="smallBold">Notes and worked examples</ThemedText>
   <MathText>{content.notes_md}</MathText>
  </View>
  <ThemedView type="backgroundElement" style={styles.summaryCard}>
   <ThemedText type="smallBold">Summary</ThemedText>
   <MathText>{content.summary_md}</MathText>
  </ThemedView>
  <View style={styles.assessmentSection}>
   <ThemedText type="smallBold">Assessment</ThemedText>
   <ThemedText themeColor="textSecondary">Finish every quiz question to complete this lesson. Your score shows what needs more practice.</ThemedText>
   {fullResult ? <Button variant="secondary" accessibilityLabel="View latest full quiz result" onPress={() => router.push({ pathname: '/quiz/result', params: { attemptId: fullResult.id } })}>Full quiz: {fullResult.score}/{fullResult.total_questions} · View feedback</Button> : null}
   {retryResult ? <Button variant="secondary" accessibilityLabel="View latest retry result" onPress={() => router.push({ pathname: '/quiz/result', params: { attemptId: retryResult.id } })}>Latest retry: {retryResult.score}/{retryResult.total_questions} · View feedback</Button> : null}
   {assessments.isError ? <><ErrorState message="Saved results could not be loaded." /><Button variant="secondary" accessibilityLabel="Reload saved results" onPress={() => assessments.refetch()}>Reload results</Button></> : null}
  </View>
  {activity.isError ? <View><ErrorState message={activity.error.message} />
   <Button variant="secondary" accessibilityLabel="Retry lesson progress update" onPress={() => activity.mutate(lesson.id)}>Retry progress update</Button></View> : null}
  {startQuiz.isError ? <ErrorState message={startQuiz.error.message} /> : null}
  <Button accessibilityLabel="Start lesson quiz" disabled={startQuiz.isPending || activity.isPending}
   onPress={() => startQuiz.mutate(undefined, { onSuccess: (attemptId) => router.push({
    pathname: '/quiz/[lessonId]', params: { lessonId: lesson.id, attemptId, topicId: lesson.topic_id },
   }) })}>{startQuiz.isPending ? 'Starting…' : unfinished ? 'Resume full quiz' : fullResult ? 'Take full quiz again' : 'Start quiz'}</Button>
 </Screen>;
}

function lessonSubtitle(lessonNumber: number, lessonTitle: string, topicTitle?: string): string {
 const context = topicTitle && topicTitle !== lessonTitle ? topicTitle : 'Form 1';
 return 'Lesson ' + lessonNumber + ' · ' + context;
}

const styles = StyleSheet.create({
 card: { gap: Spacing.three, padding: Spacing.three, borderRadius: Spacing.two },
 readingIndicator: { gap: Spacing.one },
 readingLabel: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
 notesSection: { gap: Spacing.three },
 summaryCard: { gap: Spacing.three, padding: Spacing.three, borderRadius: Spacing.two, borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.light.border },
 assessmentSection: { gap: Spacing.one, paddingTop: Spacing.two },
});
