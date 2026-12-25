import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useState } from 'react';
import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { Screen } from '@/components/learner/screen';
import { Icon, subjectIcon } from '@/components/learner/icon';
import { Panel, Row, SectionHeading, ui } from '@/components/learner/ui';
import { ThemedText } from '@/components/themed-text';
import { useLearner } from '@/hooks/learner-provider';
import { useLearnerQuery } from '@/hooks/use-learner-query';
import { useTheme } from '@/hooks/use-theme';
import { getLearnerAssessments, getLearnerProfile, getTopics } from '@/lib/queries';
import { overallProgress } from '@/lib/learner-logic';
export default function SubjectScreen() {
  const { id, topicId } = useLocalSearchParams<{ id: string; topicId?: string }>();
  const t = useTheme(); const { preferences, setPreferences } = useLearner();
  const topics = useLearnerQuery('topics', getTopics), profile = useLearnerQuery('learner-profile', getLearnerProfile);
  const assessments = useLearnerQuery('learner-assessments', getLearnerAssessments);
  const [selection, setSelection] = useState<string | null>(null);
  const rows = (topics.data ?? []).filter(topic => topic.subjectId === id);
  const recent = rows.flatMap(topic => topic.lessons.map(lesson => ({ topic, at: lesson.lastActivityAt ?? lesson.completedAt ?? '' }))).sort((a, b) => b.at.localeCompare(a.at))[0];
  const stored = preferences.topics[id];
  const expanded = selection ?? (stored === '' ? '' : rows.some(t => t.id === stored) ? stored : rows.some(t => t.id === topicId) ? topicId : recent?.at ? recent.topic.id : rows[0]?.id);
  const total = overallProgress(rows);
  const title = rows[0]?.subjectTitle ?? 'Subject';
  return <Screen title={title} titleIcon={subjectIcon(title)} level={profile.data?.levelName} back bottomTab="index">
    {topics.isPending ? <LoadingState message="Loading topics…" /> : topics.isError ? <><ErrorState message={topics.error.message} /><Button accessibilityLabel="Reload topics" onPress={() => void topics.refetch()}>Try again</Button></> : !rows.length ? <EmptyState message="There are no available topics for this subject." /> : <>
      <SectionHeading right={<ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>{total.completed} of {total.total} lessons complete</ThemedText>}>Topics</SectionHeading>
      <View style={{ gap: 12 }}>{rows.map((topic, index) => <Panel key={topic.id} style={{ borderColor: expanded === topic.id ? t.activeBorder : t.border }}>
        <Pressable accessibilityRole="button" accessibilityLabel={topic.title} accessibilityState={{ expanded: expanded === topic.id }} onPress={() => {
          const next = expanded === topic.id ? '' : topic.id; setSelection(next); setPreferences(p => ({ ...p, topics: { ...p.topics, [id]: next } }));
        }} style={[ui.line, { minHeight: 77, padding: 14, backgroundColor: expanded === topic.id ? t.backgroundElement : t.background }]}>
          <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: expanded === topic.id ? t.primary : t.primaryLight, alignItems: 'center', justifyContent: 'center' }}><ThemedText type="smallBold" style={{ color: expanded === topic.id ? t.onPrimary : t.primaryPressed }}>{String(index + 1).padStart(2, '0')}</ThemedText></View>
          <View style={ui.flex}><ThemedText style={{ fontWeight: '700', fontSize: 15.5, lineHeight: 21, letterSpacing: -.3 }}>{topic.title}</ThemedText><ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, marginTop: 4 }}>{topic.lessons.length} {topic.lessons.length === 1 ? 'lesson' : 'lessons'}{topic.completedLessons ? ` · ${topic.completedLessons} complete` : ''}</ThemedText></View><Icon name={expanded === topic.id ? 'up' : 'down'} size={19} />
        </Pressable>
        {expanded === topic.id && topic.lessons.map(lesson => {
          const paused = assessments.data?.find(a => a.lesson_id === lesson.id && a.status === 'in_progress');
          const completed = assessments.data?.find(a => a.lesson_id === lesson.id && a.status === 'completed' && !a.is_retry);
          const reading = preferences.reading[lesson.id];
          const state = lesson.isLocked ? 'Locked' : lesson.status === 'Completed' ? `Completed${completed ? ` · ${completed.score}/${completed.total_questions}` : ''}` : paused ? 'Quiz paused' : lesson.status === 'In progress' ? `In progress${reading ? ` · Part ${reading.part + 1} of ${reading.total}` : ''}` : '';
          return <View key={lesson.id} style={{ borderTopWidth: 1, borderColor: t.border }}><Row minHeight={71} border={false} title={lesson.title} subtitle={`Lesson ${lesson.lessonNumber}${state ? ` · ${state}` : ''}`}
            leading={<View style={{ width: 36, alignItems: 'center' }}><Icon name={lesson.isLocked ? 'lock' : lesson.status === 'Completed' ? 'correct' : paused ? 'play' : lesson.status === 'In progress' ? 'reading' : 'book'} /></View>}
            onPress={() => {
              if (lesson.isLocked) router.push({ pathname: '/account/[page]', params: { page: 'subscription' } });
              else if (lesson.status === 'Completed') router.push({ pathname: '/quiz/history', params: { lessonId: lesson.id } });
              else router.push({ pathname: '/lesson/[id]', params: { id: lesson.id } });
            }} /></View>;
        })}
        {expanded === topic.id && !topic.lessons.length && <EmptyState message="Lessons will appear here when published." />}
      </Panel>)}</View>
      {assessments.isError && <><ErrorState title="Saved quiz status unavailable" message="Your topics are available. Reconnect to reload paused quizzes and scores." /><Button variant="secondary" accessibilityLabel="Reload quiz status" onPress={() => void assessments.refetch()}>Reload quiz status</Button></>}
    </>}
  </Screen>;
}
