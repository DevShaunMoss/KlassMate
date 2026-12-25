import { getAssessmentHistory, getAttemptReview, getTopics } from '@/lib/queries';
import { buildPractice } from '@/lib/design-logic';
import { useLearnerQuery } from './use-learner-query';
export function usePractice() {
  return useLearnerQuery('practice', async () => {
    const [history, topics] = await Promise.all([getAssessmentHistory(), getTopics()]);
    const results = [];
    for (let i = 0; i < history.length; i += 4) {
      const batch = await Promise.all(history.slice(i, i + 4).map(a => getAttemptReview(a.id)));
      for (const result of batch) if (result) results.push(result);
    }
    return buildPractice(results, topics);
  });
}
