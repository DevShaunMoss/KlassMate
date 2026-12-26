import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { AnswerFeedback } from '@/components/learner/answer-feedback';
import { LessonNotes } from '@/components/learner/lesson-notes';
import { MathText } from '@/components/learner/math-text';
import { Screen } from '@/components/learner/screen';
import { Panel, Row, ui } from '@/components/learner/ui';
import { ThemedText } from '@/components/themed-text';
import { useLearnerQuery } from '@/hooks/use-learner-query';
import { usePractice } from '@/hooks/use-practice';
import { useStartQuiz } from '@/hooks/use-start-quiz';
import { getAttemptReview } from '@/lib/queries';
export default function ReviewScreen() {
 const { attemptId = '', mode = 'all', questionId } = useLocalSearchParams<{ attemptId: string; mode?: string; questionId?: string }>();
 const query = useLearnerQuery('quiz-result', () => getAttemptReview(attemptId), [attemptId], !!attemptId);
 const practice = usePractice(), start = useStartQuiz(), scroll = useRef<import('react').ComponentRef<typeof ScrollView>>(null);
 const [position, setPosition] = useState<number | null>(null);
 const reviews = (query.data?.reviews ?? []).filter(r => mode !== 'missed' || !r.isCorrect);
 const index = position ?? Math.max(0, reviews.findIndex(r => r.questionId === questionId));
 const review = reviews[index], attempt = query.data?.attempt;
 const item = practice.data?.find(i => i.baseline.id === attemptId && i.original.questionId === questionId);
 const corrected = mode === 'corrected' && item?.corrected, single = mode === 'practice' || mode === 'corrected';
 function move(next: number) { setPosition(next); scroll.current?.scrollTo({ y: 0, animated: false }); }
 return <Screen title={corrected ? 'Corrected on retry' : 'Answer review'} back scrollRef={scroll}>
  {query.isPending || (mode === 'corrected' && practice.isPending) ? <LoadingState /> : query.isError ? <><ErrorState message={query.error.message} /><Button accessibilityLabel="Reload answer review" onPress={() => query.refetch()}>Try again</Button></> : mode === 'corrected' && practice.isError ? <><ErrorState message={practice.error.message} /><Button accessibilityLabel="Reload corrected answers" onPress={() => practice.refetch()}>Try again</Button></> : !review || !attempt ? <EmptyState message="There are no answers to review here." /> : <>
   {single && item && <ThemedText type="smallBold">{item.subjectTitle}</ThemedText>}
   <View style={ui.line}><ThemedText type="smallBold" style={ui.flex}>Question {review.questionNumber}</ThemedText>{!single && <ThemedText type="small" themeColor="textSecondary">{mode === 'missed' ? 'Missed' : 'Review'} {index + 1} of {reviews.length}</ThemedText>}</View>
   <MathText variant="question">{review.prompt}</MathText>
   {corrected ? <>
    <Panel><View style={ui.inset}><ThemedText type="smallBold" themeColor="textSecondary">Your first answer</ThemedText><MathText>{`${review.selectedOption}. ${review.options.find(o => o.key === review.selectedOption)?.text ?? ''}`}</MathText></View></Panel>
    <Panel soft><View style={ui.inset}><ThemedText type="smallBold">Your correct retry</ThemedText><MathText>{`${item.latest.selectedOption}. ${item.latest.options.find(o => o.key === item.latest.selectedOption)?.text ?? ''}`}</MathText></View></Panel>
    <ThemedText type="smallBold">Explanation</ThemedText><MathText variant="secondary">{item.latest.workedSolution}</MathText>
    <Panel><Row title={`Original quiz · ${attempt.score}/${attempt.total_questions}`} onPress={() => router.push({ pathname: '/quiz/result', params: { attemptId } })} border={false} /></Panel>
   </> : <AnswerFeedback feedback={review} selected={review.selectedOption} options={review.options} />}
   <LessonNotes lessonId={attempt.lesson_id} />
   {start.error && <ErrorState message={start.error} />}
   <View style={ui.actions}>
    {single ? corrected ? <Button accessibilityLabel="Corrected questions" onPress={() => router.navigate({ pathname: '/practice', params: { view: 'corrected' } })}>Corrected questions</Button> : <Button accessibilityLabel="Retry this question" disabled={start.busy} onPress={() => void start.start(attempt.lesson_id, attemptId, [review.questionId])}>{start.busy ? 'Preparing…' : 'Retry this question'}</Button> : <>
     {index < reviews.length - 1 ? <Button accessibilityLabel="Next question" icon="forward" onPress={() => move(index + 1)}>Next question</Button> : mode === 'missed' ? <Button accessibilityLabel="Retry missed questions" disabled={start.busy} onPress={() => void start.start(attempt.lesson_id, attemptId)}>{start.busy ? 'Preparing…' : `Retry ${reviews.length} missed question${reviews.length === 1 ? '' : 's'}`}</Button> : <Button accessibilityLabel="Back to results" onPress={() => router.back()}>Back to results</Button>}
     {index > 0 && <Button variant="secondary" accessibilityLabel="Previous question" onPress={() => move(index - 1)}>Previous question</Button>}
    </>}
   </View>
  </>}
 </Screen>;
}
