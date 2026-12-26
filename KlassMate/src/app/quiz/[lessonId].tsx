import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { AnswerFeedback } from '@/components/learner/answer-feedback';
import { MathText } from '@/components/learner/math-text';
import { Screen } from '@/components/learner/screen';
import { Steps, ui } from '@/components/learner/ui';
import { subjectIcon } from '@/components/learner/icon';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useLearner } from '@/hooks/learner-provider';
import { useLearnerQuery } from '@/hooks/use-learner-query';
import { restoredQuizIndex } from '@/lib/design-logic';
import { finishQuizAttempt, getQuizSession, getTopics, saveAttempt, type AnswerOptionKey } from '@/lib/queries';
export default function QuizScreen() {
 const { lessonId = '', attemptId = '' } = useLocalSearchParams<{ lessonId: string; attemptId: string }>();
 const t = useTheme(), cache = useQueryClient(); const { user, preferences, setPreferences } = useLearner();
 const query = useLearnerQuery('quiz-session', () => getQuizSession(lessonId, attemptId), [lessonId, attemptId], !!lessonId && !!attemptId);
 const topics = useLearnerQuery('topics', getTopics);
 const subject = topics.data?.find(topic => topic.lessons.some(lesson => lesson.id === lessonId))?.subjectTitle;
 const [position, setPosition] = useState<number | null>(null), [selected, setSelected] = useState<AnswerOptionKey | null>(null);
 const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
 const guard = useRef(false), scroll = useRef<import('react').ComponentRef<typeof ScrollView>>(null);
 const session = query.data, questions = session?.questions.kind === 'available' ? session.questions.questions : [];
 const index = Math.min(position ?? restoredQuizIndex(questions.map(q => q.id), session?.saved.map(s => s.questionId) ?? [], preferences.quiz[attemptId]), Math.max(0, questions.length - 1));
 const question = questions[index], feedback = session?.saved.find(s => s.questionId === question?.id);
 useEffect(() => { if (session?.attempt.status === 'completed') router.replace({ pathname: '/quiz/result', params: { attemptId } }); }, [session?.attempt.status, attemptId]);
 async function submit() {
  if (guard.current || !question || !selected || feedback) return;
  guard.current = true; setBusy(true); setError(null);
  try {
   const result = await saveAttempt(attemptId, question.id, selected);
   cache.setQueryData<Awaited<ReturnType<typeof getQuizSession>>>(['quiz-session', user?.id, lessonId, attemptId], old => old ? { ...old, saved: [...old.saved.filter(s => s.questionId !== question.id), { ...result, questionId: question.id, learningObjective: question.learningObjective }] } : old);
   setPreferences(p => ({ ...p, quiz: { ...p.quiz, [attemptId]: question.id } }));
   scroll.current?.scrollTo({ y: 0, animated: true });
  } catch (e) { setError(e instanceof Error ? e.message : 'Your answer could not be saved. Check your connection and try again.'); void query.refetch(); }
  finally { guard.current = false; setBusy(false); }
 }
 async function next() {
  if (guard.current || !feedback) return;
  if (index < questions.length - 1) { setPosition(index + 1); setSelected(null); setError(null); setPreferences(p => ({ ...p, quiz: { ...p.quiz, [attemptId]: questions[index + 1].id } })); scroll.current?.scrollTo({ y: 0, animated: false }); return; }
  guard.current = true; setBusy(true); setError(null);
  try { await finishQuizAttempt(attemptId); await cache.invalidateQueries(); router.replace({ pathname: '/quiz/result', params: { attemptId } }); }
  catch (e) { setError(e instanceof Error ? e.message : 'The result could not be saved. Please try again.'); }
  finally { guard.current = false; setBusy(false); }
 }
 return <Screen title={subject ?? 'Lesson quiz'} titleIcon={subject ? subjectIcon(subject) : undefined} back scrollRef={scroll}>
  {query.isPending ? <LoadingState message="Loading your quiz…" /> : query.isError ? <><ErrorState message={query.error.message} /><Button accessibilityLabel="Reload quiz" onPress={() => query.refetch()}>Try again</Button></> : session?.questions.kind === 'locked' ? <><EmptyState message="This lesson requires an active subscription." /><Button accessibilityLabel="View subscription" onPress={() => router.push('/account/subscription')}>View subscription</Button></> : !question ? <EmptyState message="This quiz has no available questions." /> : <>
   <View style={{ gap: 10 }}><View style={ui.line}><ThemedText type="smallBold" style={ui.flex}>{session?.attempt.is_retry ? 'Retry' : 'Question'} {index + 1} of {questions.length}</ThemedText><ThemedText type="small" themeColor="textSecondary">{session?.attempt.is_retry || question.questionNumber !== index + 1 ? `Original question ${question.questionNumber}` : 'Lesson quiz'}</ThemedText></View><Steps count={questions.length} position={index} label={`Question ${index + 1} of ${questions.length}`} /></View>
   <MathText variant="question">{question.prompt}</MathText>
   {feedback ? <AnswerFeedback feedback={feedback} selected={feedback.selectedOption} options={question.options} /> : <View style={{ gap: 11 }}>{question.options.map(option => <Pressable key={option.key} accessibilityRole="radio" accessibilityState={{ checked: selected === option.key, disabled: busy }} accessibilityLabel={`Option ${option.key}: ${option.text}`} disabled={busy} onPress={() => setSelected(option.key)} style={[ui.line, { alignItems: 'center', padding: 13, minHeight: 60, borderWidth: selected === option.key ? 2 : 1, borderRadius: 13, borderColor: selected === option.key ? t.primary : t.border, backgroundColor: selected === option.key ? t.primaryLight : t.background }]}><View style={{ minWidth: 32, minHeight: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: selected === option.key ? t.primary : t.primaryLight }}><ThemedText type="smallBold" style={{ color: selected === option.key ? t.onPrimary : t.primaryPressed }}>{option.key}</ThemedText></View><View style={ui.flex}><MathText>{option.text}</MathText></View></Pressable>)}</View>}
   {error && <ErrorState title="Please try again" message={error} />}
   <View style={ui.actions}><Button accessibilityLabel={feedback ? index === questions.length - 1 ? 'See result' : 'Next question' : 'Check answer'} disabled={busy || (!feedback && !selected)} icon={feedback ? 'forward' : undefined} onPress={() => void (feedback ? next() : submit())}>{busy ? feedback ? 'Saving result…' : 'Checking…' : feedback ? index === questions.length - 1 ? 'See result' : 'Next question' : 'Check answer'}</Button></View>
  </>}
 </Screen>;
}
