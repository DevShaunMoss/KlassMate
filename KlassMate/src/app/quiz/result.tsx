import { useMutation, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { MathText } from '@/components/learner/math-text';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getAttemptReview, getTopics, startQuizAttempt, type AttemptReview } from '@/lib/queries';
import { useTheme } from '@/hooks/use-theme';

function ReviewRow({ item }: { item: AttemptReview }) {
 const selectedText = item.options.find((option) => option.key === item.selectedOption)?.text ?? '';
 const correctText = item.options.find((option) => option.key === item.correctOption)?.text ?? '';
 return <ThemedView type="backgroundElement" style={styles.review}>
  <ThemedText type="smallBold">Question {item.questionNumber}</ThemedText>
  <MathText>{item.prompt}</MathText>
  <ThemedText type="small" themeColor="textSecondary">Your answer: {item.selectedOption}</ThemedText>
  <MathText>{selectedText}</MathText>
  <ThemedText type="small" themeColor="textSecondary">Correct answer: {item.correctOption}</ThemedText>
  <MathText>{correctText}</MathText>
  <MathText>{item.workedSolution}</MathText>
  {item.learningObjective ? <ThemedText type="small" themeColor="textSecondary">Practise: {item.learningObjective}</ThemedText> : null}
 </ThemedView>;
}
export default function QuizResultScreen() {
 const theme = useTheme();
 const params = useLocalSearchParams<{ attemptId: string }>();
 const attemptId = Array.isArray(params.attemptId) ? params.attemptId[0] ?? '' : params.attemptId ?? '';
 const resultQuery = useQuery({ queryKey: ['quiz-result', attemptId], queryFn: () => getAttemptReview(attemptId), enabled: !!attemptId });
 const topicsQuery = useQuery({ queryKey: ['topics'], queryFn: getTopics });
 const retry = useMutation({ mutationFn: (lessonId: string) => startQuizAttempt(lessonId, attemptId) });
 if (!attemptId) return <Screen title="Quiz result"><EmptyState message="This result link is missing its attempt ID." /></Screen>;
 if (resultQuery.isPending) return <Screen title="Quiz result"><LoadingState message="Loading your result…" /></Screen>;
 if (resultQuery.isError) return <Screen title="Quiz result"><ErrorState message={resultQuery.error.message} /><Button accessibilityLabel="Retry loading result" onPress={() => resultQuery.refetch()}>Try again</Button></Screen>;
 if (!resultQuery.data) return <Screen title="Quiz result"><EmptyState message="This quiz result is unavailable." /></Screen>;
 const { attempt, reviews } = resultQuery.data;
 const missed = reviews.filter((item) => !item.isCorrect);
 const currentTopicIndex = (topicsQuery.data ?? []).findIndex((topic) => topic.id === attempt.topic_id);
 const nextTopic = currentTopicIndex >= 0
  ? topicsQuery.data?.slice(currentTopicIndex + 1).find((topic) => topic.subjectId === attempt.subject_id)
  : undefined;
 const topicTitle = topicsQuery.data?.find((topic) => topic.id === attempt.topic_id)?.title ?? 'Quiz';
 return <Screen title="Quiz complete" scroll={false}>
  <FlatList data={missed} keyExtractor={(item) => item.questionId} renderItem={({ item }) => <ReviewRow item={item} />}
   ItemSeparatorComponent={Separator}
   ListHeaderComponent={<View style={styles.header}>
    <ThemedView type="backgroundElement" style={styles.scoreCard}>
     <ThemedText type="small" themeColor="textSecondary">{topicTitle}</ThemedText>
     <ThemedText type="smallBold">{attempt.is_retry ? 'Missed-question retry' : 'Full lesson quiz'}</ThemedText>
     <ThemedText style={[styles.score, { color: theme.primary }]}>{attempt.score ?? 0}/{attempt.total_questions}</ThemedText>
     <ThemedText type="smallBold">{missed.length ? 'Completed · More practice needed' : 'Completed · All answers correct'}</ThemedText>
     <ThemedText type="small" themeColor="textSecondary">{attempt.is_retry ? 'This retry is separate from your full-quiz score.' : 'Lesson completion is saved even when some answers need practice.'}</ThemedText>
    </ThemedView>
    <ThemedText type="smallBold">To review</ThemedText>
    <ThemedText themeColor="textSecondary">{missed.length ? 'Review each missed question and its worked solution.' : 'You answered every question correctly.'}</ThemedText>
   </View>}
   ListEmptyComponent={<EmptyState message="There are no missed questions to review." />}
   ListFooterComponent={<View style={styles.footer}>
    {retry.isError ? <ErrorState message={retry.error.message} /> : null}
    <Button accessibilityLabel="Retry missed questions" disabled={!missed.length || retry.isPending}
     onPress={() => retry.mutate(attempt.lesson_id, { onSuccess: (newAttemptId) => router.replace({
      pathname: '/quiz/[lessonId]', params: { lessonId: attempt.lesson_id, attemptId: newAttemptId, topicId: attempt.topic_id },
     }) })}>{retry.isPending ? 'Preparing…' : 'Retry missed questions'}</Button>
    {attempt.retry_of_attempt_id ? <Button variant="secondary" accessibilityLabel="View result before this retry" onPress={() => router.replace({ pathname: '/quiz/result', params: { attemptId: attempt.retry_of_attempt_id! } })}>View result before this retry</Button> : null}
    <Button variant="secondary" accessibilityLabel="Return to lesson" onPress={() => router.replace({ pathname: '/lesson/[id]', params: { id: attempt.lesson_id } })}>Return to lesson</Button>
    {topicsQuery.isError ? <ErrorState message="The next topic could not be loaded." /> : null}
    <Pressable accessibilityRole="link" accessibilityLabel="Go to next topic" onPress={() => nextTopic
     ? router.replace({ pathname: '/topic/[id]', params: { id: nextTopic.id } })
     : router.replace('/(tabs)')} style={styles.link}>
     <ThemedText type="smallBold" style={styles.underline}>Next topic</ThemedText>
    </Pressable>
   </View>} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} />
 </Screen>;
}
function Separator() { return <View style={styles.separator} />; }
const styles = StyleSheet.create({
 content: { paddingBottom: Spacing.five }, header: { gap: Spacing.two, paddingBottom: Spacing.three },
 scoreCard: { alignItems: 'center', gap: Spacing.one, padding: Spacing.four, borderRadius: Spacing.three },
 score: { fontSize: 48, lineHeight: 56, fontWeight: '800' },
 review: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three },
 separator: { height: Spacing.two }, footer: { gap: Spacing.three, paddingTop: Spacing.three },
 link: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: Spacing.one },
 underline: { textDecorationLine: 'underline' },
});
