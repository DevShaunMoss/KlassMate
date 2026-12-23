import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { ProgressBar } from '@/components/learner/progress-bar';
import { Screen } from '@/components/learner/screen';
import { SubjectPicker } from '@/components/learner/subject-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getAssessmentHistory, getTopics } from '@/lib/queries';
import { getAssessmentSummary, latestFullQuizResults, overallProgress } from '@/lib/learner-logic';

export default function ProgressScreen() {
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const topicsQuery = useQuery({ queryKey: ['topics'], queryFn: getTopics });
  const historyQuery = useQuery({ queryKey: ['assessment-history'], queryFn: getAssessmentHistory });
  if (topicsQuery.isPending || historyQuery.isPending) return <Screen title="Progress"><LoadingState message="Loading your saved progress…" /></Screen>;
  if (topicsQuery.isError || historyQuery.isError) return <Screen title="Progress"><ErrorState message={topicsQuery.error?.message ?? historyQuery.error?.message} />
    <Button accessibilityLabel="Reload progress" onPress={() => { void Promise.all([topicsQuery.refetch(), historyQuery.refetch()]); }}>Try again</Button></Screen>;
  const subjects = [...new Map(topicsQuery.data.map((topic) => [topic.subjectId, { id: topic.subjectId, title: topic.subjectTitle }])).values()];
  const selected = subjects.some((subject) => subject.id === subjectId) ? subjectId : subjects[0]?.id ?? null;
  const topics = topicsQuery.data.filter((topic) => topic.subjectId === selected);
  const history = historyQuery.data.filter((attempt) => attempt.subject_id === selected);
  const overall = overallProgress(topics);
  const full = getAssessmentSummary(latestFullQuizResults(history));
  const names = new Map(topics.flatMap((topic) => topic.lessons.map((lesson) => [lesson.id, lesson.title])));
  const legacy = topics.flatMap((topic) => topic.lessons).filter((lesson) => lesson.hasLegacyCompletion).length;
  return <Screen title="Progress">
    <ThemedText type="smallBold">Choose a Form 1 subject</ThemedText>
    <SubjectPicker subjects={subjects} selected={selected} onSelect={setSubjectId} />
    {!topics.length ? <EmptyState message="Progress will appear when lessons are available." /> : <>
      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">Lesson completion</ThemedText>
        <ThemedText>{overall.completed} of {overall.total} lessons complete</ThemedText>
        <ProgressBar value={overall.percent} label="Selected subject lesson completion" />
        {legacy ? <ThemedText type="small" themeColor="textSecondary">{legacy} older completion {legacy === 1 ? 'record is' : 'records are'} retained in history. Finish a full quiz to confirm completion; older Start quiz taps are not assessment evidence.</ThemedText> : null}
      </ThemedView>
      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">Full-quiz performance</ThemedText>
        <ThemedText>{full.attempts ? `${full.correct} of ${full.total} answers correct` : 'Not yet assessed'}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">Latest full result for each assessed lesson in this subject. Retry scores are listed separately below.</ThemedText>
      </ThemedView>
      {topics.map((topic) => <ThemedView key={topic.id} type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">{topic.title}</ThemedText>
        <ThemedText>{topic.completedLessons} of {topic.totalLessons} lessons complete</ThemedText>
        <Button variant="secondary" accessibilityLabel={'Open ' + topic.title} onPress={() => router.push({ pathname: '/topic/[id]', params: { id: topic.id } })}>Open topic</Button>
      </ThemedView>)}
    </>}
    <ThemedText type="smallBold">Saved assessment results</ThemedText>
    {!history.length ? <EmptyState message="No completed quizzes in this subject yet." /> : history.map((attempt) => <View key={attempt.id} style={styles.card}>
      <ThemedText type="smallBold">{names.get(attempt.lesson_id) ?? 'Earlier lesson'}</ThemedText>
      <ThemedText>{attempt.is_retry ? 'Missed-question retry' : 'Full lesson quiz'}: {attempt.score}/{attempt.total_questions} · {attempt.completed_at?.slice(0, 10)}</ThemedText>
      <Button variant="secondary" accessibilityLabel={'View ' + (attempt.is_retry ? 'retry' : 'full quiz') + ' feedback'} onPress={() => router.push({ pathname: '/quiz/result', params: { attemptId: attempt.id } })}>View feedback</Button>
    </View>)}
  </Screen>;
}
const styles = StyleSheet.create({ card: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three } });
