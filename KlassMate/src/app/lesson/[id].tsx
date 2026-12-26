import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { MathText } from '@/components/learner/math-text';
import { Screen } from '@/components/learner/screen';
import { Icon, subjectIcon, type IconName } from '@/components/learner/icon';
import { IconButton, Panel, Row, Steps, ui } from '@/components/learner/ui';
import { ThemedText } from '@/components/themed-text';
import { useLearner, useReadingSize } from '@/hooks/learner-provider';
import { useLearnerQuery } from '@/hooks/use-learner-query';
import { useStartQuiz } from '@/hooks/use-start-quiz';
import { getLessonContent, getLessonAssessments, getQuestions, getTopics, markLessonInProgress } from '@/lib/queries';
import { lessonParts } from '@/lib/design-logic';
export default function LessonScreen() {
  const { id, restart } = useLocalSearchParams<{ id: string; restart?: string }>();
  const { preferences, setPreferences } = useLearner(); const size = useReadingSize(); const cache = useQueryClient();
  const content = useLearnerQuery('lesson-content', () => getLessonContent(id), [id]);
  const topics = useLearnerQuery('topics', getTopics);
  const assessments = useLearnerQuery('lesson-assessments', () => getLessonAssessments(id), [id]);
  const questions = useLearnerQuery('lesson-question-count', () => getQuestions(id), [id], content.data?.kind === 'available');
  const [current, setCurrent] = useState<number | null>(restart ? 0 : null), [contents, setContents] = useState(false), [revealed, setRevealed] = useState(false);
  const parts = content.data?.kind === 'available' ? lessonParts(content.data.content.notes_md) : [];
  const part = Math.max(0, Math.min(current ?? preferences.reading[id]?.part ?? 0, parts.length - 1));
  const section = parts[part]; const scroll = useRef<import('react').ComponentRef<typeof ScrollView>>(null); const restored = useRef(''); const marked = useRef('');
  const pending = useRef<{ part: number; offset: number; total: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function flush() {
    if (timer.current) clearTimeout(timer.current);
    const position = pending.current; pending.current = null;
    if (position) setPreferences(p => ({ ...p, reading: { ...p.reading, [id]: position } }));
  }
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    const position = pending.current;
    if (position) setPreferences(p => ({ ...p, reading: { ...p.reading, [id]: position } }));
  }, [id, setPreferences]);
  useFocusEffect(useCallback(() => {
    if (!contents) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { restored.current = ''; setContents(false); return true; });
    return () => sub.remove();
  }, [contents]));
  const activity = useMutation({ mutationFn: () => markLessonInProgress(id), onSuccess: () => { void cache.invalidateQueries({ queryKey: ['topics'] }); } });
  const mark = activity.mutate;
  useEffect(() => { if (content.data?.kind === 'available' && marked.current !== id) { marked.current = id; mark(); } }, [content.data?.kind, id, mark]);
  const start = useStartQuiz();
  const topic = topics.data?.find(t => t.lessons.some(l => l.id === id));
  const subject = topic?.subjectTitle ?? 'Lesson';
  const paused = assessments.data?.find(a => !a.is_retry && a.status === 'in_progress');
  const full = assessments.data?.find(a => !a.is_retry && a.status === 'completed');
  function change(next: number) {
    flush(); setCurrent(next); setContents(false); setRevealed(false); restored.current = '';
    setPreferences(p => ({ ...p, reading: { ...p.reading, [id]: { part: next, offset: 0, total: parts.length } } }));
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  function launch() { flush(); if (paused) router.push({ pathname: '/quiz/[lessonId]', params: { lessonId: id, attemptId: paused.id } }); else void start.start(id); }
  const count = questions.data?.kind === 'available' ? questions.data.questions.length : 0;
  return <Screen title={subject} titleIcon={subjectIcon(subject)} back scrollRef={scroll}
    action={content.data?.kind === 'available' ? <IconButton name={contents ? 'close' : 'list'} label={contents ? 'Close lesson contents' : 'Lesson contents'} onPress={() => { flush(); restored.current = ''; setContents(v => !v); if (!contents) scroll.current?.scrollTo({ y: 0, animated: false }); }} /> : undefined}
    onScroll={e => { if (!contents && parts.length && restored.current === `${id}:${part}`) {
      pending.current = { part, offset: e.nativeEvent.contentOffset.y, total: parts.length };
      if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(flush, 400);
    } }} onContentSizeChange={() => {
      if (!contents && parts.length && restored.current !== `${id}:${part}`) {
        const saved = preferences.reading[id]; scroll.current?.scrollTo({ y: !restart && saved?.part === part ? saved.offset : 0, animated: false }); restored.current = `${id}:${part}`;
      }
    }}>
    {content.isPending ? <LoadingState message="Loading lesson…" /> : content.isError ? <><ErrorState message={content.error.message} /><Button accessibilityLabel="Reload lesson" onPress={() => void content.refetch()}>Try again</Button></> : content.data?.kind === 'locked' ? <><Panel soft style={ui.inset}><Icon name="lock" /><ThemedText type="subtitle">This lesson is locked</ThemedText><ThemedText>Ask your KlassMate administrator about full access. Form 1 Mathematics and the first lesson in each other subject remain free.</ThemedText></Panel><Button accessibilityLabel="Subscription details" onPress={() => router.push({ pathname: '/account/[page]', params: { page: 'subscription' } })}>View subscription</Button></> : content.data?.kind !== 'available' ? <EmptyState message="This lesson's notes are not available yet." /> : <>
      {!contents && <><View style={[ui.line, { justifyContent: 'space-between' }]}><ThemedText type="smallBold" themeColor="primaryPressed">Lesson {content.data.lesson.lesson_number}</ThemedText><ThemedText type="small" themeColor="textSecondary">Part {part + 1} of {parts.length || 1}</ThemedText></View><Steps count={parts.length || 1} position={part} label="Lesson sections" /></>}
      <ThemedText type="title" style={{ fontSize: Math.max(23, size.question), lineHeight: Math.max(29, size.question * 1.25), letterSpacing: -.65 }}>{content.data.lesson.title}</ThemedText>
      {contents ? <><ThemedText type="smallBold">Lesson contents</ThemedText><View>{parts.map((p, i) => <Row key={i} title={p.title} selected={i === part} leading={<ThemedText type="smallBold" themeColor="primaryPressed" style={{ width: 32, textAlign: 'center' }}>{i + 1}</ThemedText>} onPress={() => change(i)} />)}<Row title="Lesson quiz" icon="quiz" onPress={() => { setContents(false); change(Math.max(0, parts.length - 1)); }} /></View></> : <>
        {section && <><View style={[ui.line, { gap: 8 }]}><Icon name={({ objective: 'target', ideas: 'idea', example: 'notes', practice: 'edit', notes: 'book' } as Record<string, IconName>)[section.kind]} size={19} /><ThemedText type="smallBold" themeColor="primaryPressed" style={{ fontSize: 15 }}>{section.title}</ThemedText></View><MathText>{section.markdown}</MathText>
          {section.answer && <><Button variant="secondary" icon={revealed ? 'up' : 'down'} accessibilityLabel={revealed ? 'Hide answer' : 'Show answer'} onPress={() => setRevealed(v => !v)}>{revealed ? 'Hide answer' : 'Show answer'}</Button>{revealed && <Panel soft style={ui.inset}><MathText variant="secondary">{section.answer}</MathText></Panel>}</>}
          {part === 0 && section.kind === 'objective' && <Panel soft style={ui.inset}><View style={ui.line}><Icon name="list" size={19} /><ThemedText type="smallBold" themeColor="primaryPressed">In this lesson</ThemedText></View>{parts.slice(1).map((p, i) => <ThemedText key={i} style={{ fontSize: 14 }}>{p.title}</ThemedText>)}{count > 0 && <ThemedText type="small">{count} quiz questions</ThemedText>}</Panel>}
        </>}
        {part === parts.length - 1 && content.data.content.summary_md.trim() && <Panel soft style={ui.inset}><View style={ui.line}><Icon name="bookmark" size={19} /><ThemedText type="smallBold" themeColor="primaryPressed">Remember</ThemedText></View><MathText variant="secondary">{content.data.content.summary_md}</MathText></Panel>}
        {activity.isError && <><ErrorState title="Reading activity not saved" message="Your reading position is kept on this device. Reconnect to save activity." /><Button variant="secondary" accessibilityLabel="Save reading activity again" onPress={() => activity.mutate()}>Try saving again</Button></>}
        {start.error && <ErrorState title="Quiz could not start" message={start.error} />}
        {assessments.isError && <><ErrorState title="Saved quizzes could not load" message="Reconnect to check for a paused quiz." /><Button variant="secondary" accessibilityLabel="Reload saved quizzes" onPress={() => void assessments.refetch()}>Try again</Button></>}
        <View style={[ui.actions, ui.line]}>{part > 0 && <IconButton name="back" label="Previous lesson part" onPress={() => change(part - 1)} />}<View style={ui.flex}>{part < parts.length - 1 ? <Button icon="forward" accessibilityLabel={`Next: ${parts[part + 1].title}`} onPress={() => change(part + 1)}>{parts[part + 1].title}</Button> : <Button icon="forward" accessibilityLabel={paused ? 'Resume quiz' : 'Start quiz'} disabled={start.busy || assessments.isPending || assessments.isError || questions.isPending || questions.isError || count === 0} onPress={launch}>{start.busy ? 'Preparing…' : paused ? 'Resume quiz' : full ? 'Retake full quiz' : count ? `Start quiz · ${count} questions` : 'Quiz not available yet'}</Button>}</View></View>
        {questions.isError && <Button variant="secondary" accessibilityLabel="Reload lesson quiz" onPress={() => void questions.refetch()}>Reload quiz information</Button>}
        {full && <Button variant="link" accessibilityLabel="View saved quiz results" onPress={() => router.push({ pathname: '/quiz/history', params: { lessonId: id } })}>View saved results</Button>}
      </>}
    </>}
  </Screen>;
}
