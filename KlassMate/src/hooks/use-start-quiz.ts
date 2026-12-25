import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { startQuizAttempt } from '@/lib/queries';
export function useStartQuiz() {
 const cache = useQueryClient(); const guard = useRef(false), keys = useRef(new Map<string, string>());
 const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
 async function start(lessonId: string, retryOf?: string, questionIds?: string[]) {
  if (guard.current) return;
  guard.current = true; setBusy(true); setError(null);
  const scope = JSON.stringify([lessonId, retryOf, questionIds]);
  if (!keys.current.has(scope)) keys.current.set(scope, `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  try { const attemptId = await startQuizAttempt(lessonId, retryOf, questionIds, keys.current.get(scope)); keys.current.delete(scope); await cache.invalidateQueries({ queryKey: ['learner-assessments'] }); router.push({ pathname: '/quiz/[lessonId]', params: { lessonId, attemptId } }); }
  catch (e) { setError(e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : 'The quiz could not be opened. Please try again.'); }
  finally { guard.current = false; setBusy(false); }
 }
 return { start, busy, error };
}
