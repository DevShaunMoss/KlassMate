import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { Screen } from '@/components/learner/screen';
import { Panel, Row, SectionHeading, ui } from '@/components/learner/ui';
import { ThemedText } from '@/components/themed-text';
import { useLearnerQuery } from '@/hooks/use-learner-query';
import { useStartQuiz } from '@/hooks/use-start-quiz';
import { getLessonAssessments, getTopics } from '@/lib/queries';
export default function HistoryScreen() {
 const { lessonId = '' } = useLocalSearchParams<{ lessonId: string }>(); const start = useStartQuiz();
 const history = useLearnerQuery('lesson-assessments', () => getLessonAssessments(lessonId), [lessonId], !!lessonId), topics = useLearnerQuery('topics', getTopics);
 const lesson = topics.data?.flatMap(t => t.lessons).find(l => l.id === lessonId);
 const attempts = history.data ?? [], full = [...attempts].reverse().filter(a => !a.is_retry), retry = [...attempts].reverse().filter(a => a.is_retry);
 return <Screen title="Quiz history" back><ThemedText type="subtitle">{lesson?.title ?? 'Lesson quiz'}</ThemedText><SectionHeading right={<ThemedText type="small" themeColor="textSecondary">Latest first</ThemedText>}>Results</SectionHeading>
  {history.isPending ? <LoadingState /> : history.isError ? <><ErrorState message={history.error.message} /><Button accessibilityLabel="Reload history" onPress={() => history.refetch()}>Try again</Button></> : !attempts.length ? <EmptyState message="Your full quizzes and retries will appear here." /> : <Panel>{attempts.map((a, i) => <Row key={a.id} icon={a.is_retry ? 'retry' : 'quiz'} title={a.is_retry ? `Retry ${retry.findIndex(r => r.id === a.id) + 1}` : 'Full quiz'} subtitle={a.is_retry ? `From ${full.some(f => f.id === a.retry_of_attempt_id) ? `quiz ${full.findIndex(f => f.id === a.retry_of_attempt_id) + 1}` : `retry ${retry.findIndex(r => r.id === a.retry_of_attempt_id) + 1}`}` : `Quiz ${full.findIndex(f => f.id === a.id) + 1}`} trailing={<ThemedText type="smallBold">{a.status === 'completed' ? `${a.score}/${a.total_questions}` : 'Paused'}</ThemedText>} onPress={() => router.push(a.status === 'completed' ? { pathname: '/quiz/result', params: { attemptId: a.id } } : { pathname: '/quiz/[lessonId]', params: { lessonId, attemptId: a.id } })} border={i < attempts.length - 1} />)}</Panel>}
  {start.error && <ErrorState message={start.error} />}<View style={ui.actions}><Button accessibilityLabel="Retake full quiz" disabled={start.busy || !lessonId} onPress={() => void start.start(lessonId)}>{start.busy ? 'Preparing…' : 'Retake full quiz'}</Button><Button variant="secondary" accessibilityLabel="Read lesson again" onPress={() => router.push({ pathname: '/lesson/[id]', params: { id: lessonId, restart: '1' } })}>Read lesson again</Button></View>
 </Screen>;
}
