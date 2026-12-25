import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { Screen } from '@/components/learner/screen';
import { Icon } from '@/components/learner/icon';
import { Panel, Ring, Row, SectionHeading, ui } from '@/components/learner/ui';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useLearnerQuery } from '@/hooks/use-learner-query';
import { useStartQuiz } from '@/hooks/use-start-quiz';
import { fullAttemptRoot } from '@/lib/design-logic';
import { getAttemptReview, getLessonAssessments, getTopics } from '@/lib/queries';
export default function QuizResultScreen() {
 const { attemptId = '' } = useLocalSearchParams<{ attemptId: string }>(); const t = useTheme(), start = useStartQuiz();
 const query = useLearnerQuery('quiz-result', () => getAttemptReview(attemptId), [attemptId], !!attemptId);
 const topics = useLearnerQuery('topics', getTopics);
 const lessonId = query.data?.attempt.lesson_id ?? '';
 const history = useLearnerQuery('lesson-assessments', () => getLessonAssessments(lessonId), [lessonId], !!lessonId);
 const data = query.data, attempt = data?.attempt, reviews = data?.reviews ?? [], missed = reviews.filter(r => !r.isCorrect);
 const topic = topics.data?.find(topic => topic.id === attempt?.topic_id), lesson = topic?.lessons.find(l => l.id === lessonId);
 const root = attempt && fullAttemptRoot(attempt, history.data ?? []);
 const children = (history.data ?? []).filter(a => a.status === 'completed' && a.retry_of_attempt_id === attemptId);
 const openReview = (mode: string, questionId?: string) => router.push({ pathname: '/quiz/review', params: { attemptId, mode, ...(questionId ? { questionId } : {}) } });
 return <Screen title="Results" back action={attempt ? <Button variant="link" accessibilityLabel="Quiz history" onPress={() => router.push({ pathname: '/quiz/history', params: { lessonId } })}>History</Button> : undefined}>
  {query.isPending ? <LoadingState /> : query.isError ? <><ErrorState message={query.error.message} /><Button accessibilityLabel="Reload result" onPress={() => query.refetch()}>Try again</Button></> : !attempt ? <EmptyState message="This saved result could not be found." /> : <>
   <ThemedText type="subtitle">{lesson?.title ?? 'Lesson quiz'}</ThemedText>
   <View style={[ui.line, { gap: 18, paddingVertical: 6 }]}><Ring percent={attempt.total_questions ? (attempt.score ?? 0) / attempt.total_questions * 100 : 0} /><View style={[ui.flex, { gap: 4 }]}><ThemedText type="subtitle" style={{ fontSize: 21 }}>{attempt.is_retry ? 'Retry complete' : 'Quiz complete'}</ThemedText><ThemedText type="smallBold">{attempt.score} of {attempt.total_questions} correct</ThemedText><ThemedText type="small" themeColor="textSecondary">{missed.length ? `${missed.length} question${missed.length === 1 ? '' : 's'} to review` : attempt.is_retry ? 'All retry answers correct' : 'All answers correct'}</ThemedText></View></View>
   {attempt.is_retry && root && <Panel><Row title="Original quiz" subtitle="Your full-quiz score stays the same" trailing={<ThemedText type="smallBold">{history.data?.find(a => a.id === root)?.score}/{history.data?.find(a => a.id === root)?.total_questions}</ThemedText>} onPress={() => router.push({ pathname: '/quiz/result', params: { attemptId: root } })} border={false} /></Panel>}
   {children.length > 0 && <Panel>{children.map((a, i) => <Row key={a.id} title={`Retry ${children.length - i}`} trailing={<ThemedText type="smallBold">{a.score}/{a.total_questions}</ThemedText>} onPress={() => router.push({ pathname: '/quiz/result', params: { attemptId: a.id } })} border={i < children.length - 1} />)}</Panel>}
   <SectionHeading>Your answers</SectionHeading><Panel>{reviews.map((r, i) => <Row key={r.questionId} leading={<ThemedText type="smallBold" style={{ color: t.primaryPressed }}>Q{r.questionNumber}</ThemedText>} title={r.learningObjective || `Question ${r.questionNumber}`} subtitle={r.isCorrect ? 'Correct' : 'Missed'} trailing={<Icon name={r.isCorrect ? 'correct' : 'wrong'} size={19} color={r.isCorrect ? t.primary : t.danger} />} onPress={() => openReview('all', r.questionId)} border={i < reviews.length - 1} />)}</Panel>
   {history.isError && <><ErrorState message="Linked attempts could not be loaded." /><Button variant="secondary" accessibilityLabel="Reload linked attempts" onPress={() => history.refetch()}>Try again</Button></>}
   {start.error && <ErrorState message={start.error} />}
   <View style={ui.actions}><Button accessibilityLabel={missed.length ? 'Review missed questions' : 'Review answers'} onPress={() => openReview(missed.length ? 'missed' : 'all')}>{missed.length ? `Review ${missed.length} missed question${missed.length === 1 ? '' : 's'}` : 'Review answers'}</Button>
    {missed.length > 0 ? <Button variant="secondary" accessibilityLabel="Retry missed questions" disabled={start.busy} onPress={() => void start.start(lessonId, attemptId)}>{start.busy ? 'Preparing…' : 'Retry missed questions'}</Button> : <Button variant="secondary" accessibilityLabel="Back to topics" onPress={() => router.navigate({ pathname: '/subject/[id]', params: { id: attempt.subject_id, topicId: attempt.topic_id } })}>Back to topics</Button>}
    {attempt.is_retry && <View style={ui.line}><Button style={ui.flex} variant="secondary" accessibilityLabel="Practice list" onPress={() => router.navigate('/practice')}>Practice list</Button><Button style={ui.flex} variant="secondary" accessibilityLabel="My progress" onPress={() => router.navigate('/(tabs)/progress')}>My progress</Button></View>}
   </View>
  </>}
 </Screen>;
}
