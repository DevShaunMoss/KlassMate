import { Redirect } from 'expo-router';
import { useLearner } from '@/hooks/learner-provider';
export default function EntryScreen() {
  const { user, ready } = useLearner();
  return ready ? <Redirect href={user ? '/(tabs)' : '/auth'} /> : null;
}
