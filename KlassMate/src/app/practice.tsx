import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { Screen } from '@/components/learner/screen';
import { Panel, Row, SectionHeading, Segments, ui } from '@/components/learner/ui';
import { ThemedText } from '@/components/themed-text';
import { usePractice } from '@/hooks/use-practice';
import { groupPractice } from '@/lib/design-logic';
export default function PracticeScreen() {
 const { view } = useLocalSearchParams<{ view?: string }>(); const [selected, setSelected] = useState<'outstanding' | 'corrected'>(view === 'corrected' ? 'corrected' : 'outstanding');
 const query = usePractice(), items = query.data ?? [], corrected = selected === 'corrected';
 const left = items.filter(i => !i.corrected).length, done = items.filter(i => i.corrected).length;
 const groups = groupPractice(items, corrected);
 return <Screen title="Practice" back bottomTab="progress">
  <Segments options={[{ value: 'outstanding', label: `To practise (${left})` }, { value: 'corrected', label: `Corrected (${done})` }]} value={selected} onChange={setSelected} />
  {query.isPending ? <LoadingState /> : query.isError ? <><ErrorState message={query.error.message} /><Button accessibilityLabel="Reload practice" onPress={() => query.refetch()}>Try again</Button></> : <>
   <ThemedText type="small" themeColor="textSecondary">{corrected ? 'Open a question to compare your retry with your original answer.' : `${left} question${left === 1 ? '' : 's'} left. Choose a skill to review your answer and try again.`}</ThemedText>
   {!groups.length && <EmptyState message={corrected ? 'Questions you correct on a completed retry will appear here.' : 'No outstanding questions. Complete a lesson quiz to discover what to practise next.'} />}
   {groups.map(group => <View key={group[0].baseline.subject_id} style={ui.stack}><SectionHeading right={<ThemedText type="small" themeColor="textSecondary">{group.length} question{group.length === 1 ? '' : 's'}</ThemedText>}>{group[0].subjectTitle}</SectionHeading><Panel>{group.map((item, i) => <Row key={`${item.baseline.id}:${item.original.questionId}`} icon={corrected ? 'correct' : 'target'} title={item.original.learningObjective || item.lessonTitle} subtitle={`Question ${item.original.questionNumber} · ${item.lessonTitle}`} border={i < group.length - 1} onPress={() => router.push({ pathname: '/quiz/review', params: { attemptId: item.baseline.id, questionId: item.original.questionId, mode: corrected ? 'corrected' : 'practice' } })} />)}</Panel></View>)}
  </>}
 </Screen>;
}
