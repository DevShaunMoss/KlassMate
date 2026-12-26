import { useQuery } from '@tanstack/react-query';
import { useLearner } from './learner-provider';
export function useLearnerQuery<T>(key: string, queryFn: () => Promise<T>, args: string[] = [], enabled = true) {
  const { user, ready } = useLearner();
  return useQuery({ queryKey: [key, user?.id, ...args], queryFn, enabled: ready && !!user && enabled });
}
