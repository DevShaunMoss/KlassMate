import { Redirect, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/learner/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { Button } from '@/components/learner/button';
import { useLearnerQuery } from '@/hooks/use-learner-query';
import { getTopic } from '@/lib/queries';
export default function TopicScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useLearnerQuery('topic', () => getTopic(id), [id]);
  if (query.data) return <Redirect href={{ pathname: '/subject/[id]', params: { id: query.data.subjectId, topicId: id } }} />;
  return <Screen title="Topic" back>{query.isPending ? <LoadingState /> : query.isError ? <><ErrorState message={query.error.message} /><Button accessibilityLabel="Reload topic" onPress={() => void query.refetch()}>Try again</Button></> : <EmptyState message="This topic is unavailable." />}</Screen>;
}
