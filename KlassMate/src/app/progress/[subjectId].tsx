import { useLocalSearchParams } from 'expo-router';
import { ProgressOverview } from '@/components/learner/progress-overview';
export default function SubjectProgress() { const { subjectId } = useLocalSearchParams<{ subjectId: string }>(); return <ProgressOverview subjectId={subjectId} />; }
