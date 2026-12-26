import { useState } from 'react';
import { View } from 'react-native';
import { useLearnerQuery } from '@/hooks/use-learner-query';
import { getLessonContent } from '@/lib/queries';
import { Button } from './button';
import { EmptyState, ErrorState, LoadingState } from './data-states';
import { MathText } from './math-text';
import { Panel, Row, ui } from './ui';
export function LessonNotes({ lessonId }: { lessonId: string }) {
 const [open, setOpen] = useState(false);
 const query = useLearnerQuery('lesson-content', () => getLessonContent(lessonId), [lessonId], open);
 return <Panel><Row title="Lesson notes" icon="notes" expanded={open} onPress={() => setOpen(!open)} border={open} />{open && <View style={ui.inset}>{query.isPending ? <LoadingState /> : query.isError ? <><ErrorState message={query.error.message} /><Button accessibilityLabel="Reload lesson notes" onPress={() => query.refetch()}>Try again</Button></> : query.data?.kind === 'available' ? <MathText variant="secondary">{query.data.content.notes_md}</MathText> : <EmptyState message="These notes are not available with your current access." />}</View>}</Panel>;
}
