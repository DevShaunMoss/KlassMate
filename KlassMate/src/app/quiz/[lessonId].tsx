import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { MathText } from '@/components/learner/math-text';
import { ProgressBar } from '@/components/learner/progress-bar';
import { QuizOption } from '@/components/learner/quiz-option';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { finishQuizAttempt, getQuizSession, saveAttempt, type AnswerOptionKey, type AttemptFeedback, type Question } from '@/lib/queries';

function optionState(option: AnswerOptionKey, selected: AnswerOptionKey | null, feedback: AttemptFeedback | undefined) {
 if (!feedback) return undefined;
 if (option === feedback.correctOption) return 'correct' as const;
 if (option === selected && !feedback.isCorrect) return 'selected_wrong' as const;
 return undefined;
}
export default function QuizScreen() {
 const params = useLocalSearchParams<{ lessonId: string; attemptId: string; topicId?: string }>();
 const lessonId = Array.isArray(params.lessonId) ? params.lessonId[0] ?? '' : params.lessonId ?? '';
 const attemptId = Array.isArray(params.attemptId) ? params.attemptId[0] ?? '' : params.attemptId ?? '';
 const topicId = Array.isArray(params.topicId) ? params.topicId[0] ?? '' : params.topicId ?? '';
 const queryClient = useQueryClient();
 const questionsQuery = useQuery({ queryKey: ['quiz-session', lessonId, attemptId], queryFn: () => getQuizSession(lessonId, attemptId), enabled: !!lessonId && !!attemptId, staleTime: 0 });
 const [position, setPosition] = useState<number | null>(null);
 const [selected, setSelected] = useState<AnswerOptionKey | null>(null);
 const answer = useMutation({ mutationFn: (item: { questionId: string; option: AnswerOptionKey }) => saveAttempt(attemptId, item.questionId, item.option) });
 const finish = useMutation({
  mutationFn: () => finishQuizAttempt(attemptId),
  onSuccess: async () => { await Promise.all([
   queryClient.invalidateQueries({ queryKey: ['topics'] }),
   queryClient.invalidateQueries({ queryKey: ['topic-progress'] }),
   queryClient.invalidateQueries({ queryKey: ['assessment-history'] }),
   queryClient.invalidateQueries({ queryKey: ['lesson-assessments', lessonId] }),
  ]); },
 });
 const session = questionsQuery.data;
 const questions = session?.questions.kind === 'available' ? session.questions.questions : [];
 const firstUnanswered = questions.findIndex((question) => !session?.saved.some((saved) => saved.questionId === question.id));
 const index = position ?? (firstUnanswered >= 0 ? firstUnanswered : Math.max(0, questions.length - 1));
 useEffect(() => {
  if (session?.attempt.status === 'completed') router.replace({ pathname: '/quiz/result', params: { attemptId } });
 }, [session?.attempt.status, attemptId]);

 if (!lessonId || !attemptId) return <Screen title="Quiz"><EmptyState message="This quiz link is missing its lesson or attempt." /></Screen>;
 if (questionsQuery.isPending) return <Screen title="Quiz"><LoadingState message="Loading lesson quiz…" /></Screen>;
 if (questionsQuery.isError) return <Screen title="Quiz"><ErrorState message={questionsQuery.error.message} /><Button accessibilityLabel="Retry loading questions" onPress={() => questionsQuery.refetch()}>Try again</Button></Screen>;
 if (session?.attempt.status === 'completed') return <Screen title="Quiz"><LoadingState message="Opening your saved result…" /></Screen>;
 if (questionsQuery.data.questions.kind === 'locked') return <Screen title="Quiz"><ThemedView type="backgroundElement" style={styles.card}><ThemedText type="smallBold">Locked</ThemedText><ThemedText themeColor="textSecondary">Quiz questions require an active subscription.</ThemedText></ThemedView><Button accessibilityLabel="Open Account" onPress={() => router.push('/(tabs)/account')}>Open Account</Button></Screen>;
 if (!questions.length) return <Screen title="Quiz"><EmptyState message="There are no questions for this lesson yet." /><Button variant="secondary" accessibilityLabel="Return to lesson topic" onPress={() => topicId ? router.replace({ pathname: '/topic/[id]', params: { id: topicId } }) : router.replace('/(tabs)')}>Return to topic</Button></Screen>;

 const question: Question = questions[index] ?? questions[0]!;
 const savedAnswer = session?.saved.find((saved) => saved.questionId === question.id);
 const feedback = answer.data ?? savedAnswer;
 const displayedSelection = savedAnswer?.selectedOption ?? selected;
 const isLast = index === questions.length - 1;
 function advance() {
  if (!feedback) return;
  if (isLast) {
   finish.mutate(undefined, { onSuccess: () => router.replace({ pathname: '/quiz/result', params: { attemptId } }) });
   return;
  }
  setPosition(index + 1);
  setSelected(null);
  answer.reset();
 }
 return <Screen title="Quiz">
  <Pressable accessibilityRole="link" accessibilityLabel="Exit quiz and return to topic" onPress={() => topicId ? router.replace({ pathname: '/topic/[id]', params: { id: topicId } }) : router.replace('/(tabs)')} style={styles.exit}>
   <ThemedText type="smallBold" style={styles.underline}>Exit</ThemedText>
  </Pressable>
  <ThemedText type="smallBold">Question {index + 1} of {questions.length}</ThemedText>
  <ProgressBar value={((index + 1) / questions.length) * 100} label={'Question ' + (index + 1) + ' of ' + questions.length} showPercent={false} />
  <ThemedView type="backgroundElement" style={styles.question}><MathText>{question.prompt}</MathText></ThemedView>
  <View style={styles.options}>{question.options.map((option) => <QuizOption key={option.key} letter={option.key} text={option.text}
   selected={displayedSelection === option.key} disabled={!!feedback || answer.isPending} state={optionState(option.key, displayedSelection, feedback)}
   onPress={() => setSelected(option.key)} />)}</View>
  {answer.isError ? <ErrorState message={answer.error.message} /> : null}
  {finish.isError ? <ErrorState message={finish.error.message} /> : null}
  {feedback ? <ThemedView type="backgroundElement" style={styles.solution}>
   <ThemedText type="smallBold" themeColor={feedback.isCorrect ? 'success' : 'warning'}>{feedback.isCorrect ? 'Correct' : 'Not quite'}</ThemedText><MathText>{feedback.workedSolution}</MathText>
   {question.learningObjective ? <ThemedText type="small" themeColor="textSecondary">{feedback.isCorrect ? 'Learning objective: ' : 'Practise: '}{question.learningObjective}</ThemedText> : null}
  </ThemedView> : null}
  {feedback ? <Button accessibilityLabel={isLast ? 'Finish quiz and view result' : 'Next question'}
   disabled={finish.isPending} onPress={advance}>{finish.isPending ? 'Saving result…' : isLast ? 'See result' : 'Next question'}</Button>
   : <Button accessibilityLabel="Check answer" disabled={!selected || answer.isPending}
    onPress={() => selected && answer.mutate({ questionId: question.id, option: selected })}>{answer.isPending ? 'Checking…' : 'Check answer'}</Button>}
 </Screen>;
}
const styles = StyleSheet.create({ exit: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: Spacing.one },
 underline: { textDecorationLine: 'underline' }, question: { padding: Spacing.three, borderRadius: Spacing.three },
 options: { gap: Spacing.two }, solution: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three },
 card: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three } });
