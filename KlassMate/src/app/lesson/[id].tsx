import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { MathText } from '@/components/learner/math-text';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getLessonContent, markLessonComplete, markLessonInProgress } from '@/lib/queries';
import { StyleSheet, View } from 'react-native';

export default function LessonScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const lessonId = Array.isArray(params.id) ? params.id[0] ?? '' : params.id ?? '';
  const queryClient = useQueryClient();
  const contentQuery = useQuery({
    queryKey: ['lesson-content', lessonId],
    queryFn: () => getLessonContent(lessonId),
    enabled: lessonId.length > 0,
  });
  const activityLessonId =
    contentQuery.data?.kind === 'available' ? contentQuery.data.lesson.id : null;
  const activityMutation = useMutation({
    mutationFn: markLessonInProgress,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['topics'] }),
        queryClient.invalidateQueries({ queryKey: ['topic'] }),
      ]);
    },
  });
  const markInProgress = activityMutation.mutate;

  useEffect(() => {
    if (activityLessonId) {
      markInProgress(activityLessonId);
    }
  }, [activityLessonId, markInProgress]);

  const startQuiz = useMutation({
    mutationFn: () => markLessonComplete(lessonId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['topics'] }),
        queryClient.invalidateQueries({ queryKey: ['topic'] }),
        queryClient.invalidateQueries({ queryKey: ['topic-progress'] }),
      ]);
      const content = contentQuery.data;
      if (content && content.kind !== 'not_found') {
        router.push({
          pathname: '/quiz/[topicId]',
          params: { topicId: content.lesson.topic_id },
        });
      }
    },
  });

  if (!lessonId) {
    return (
      <Screen>
        <EmptyState message="This lesson link is missing its ID." />
      </Screen>
    );
  }
  if (contentQuery.isPending) {
    return (
      <Screen>
        <LoadingState message="Loading lesson…" />
      </Screen>
    );
  }
  if (contentQuery.isError) {
    return (
      <Screen>
        <ErrorState message={contentQuery.error.message} />
        <Button accessibilityLabel="Try loading this lesson again" onPress={() => contentQuery.refetch()}>
          Try again
        </Button>
      </Screen>
    );
  }

  const result = contentQuery.data;
  if (result.kind === 'not_found') {
    return (
      <Screen>
        <EmptyState message="This lesson is not available." />
      </Screen>
    );
  }
  if (result.kind === 'locked') {
    return (
      <Screen
        title={'Lesson ' + result.lesson.lesson_number}
        subtitle={result.lesson.title}>
        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText type="smallBold">Locked</ThemedText>
          <ThemedText themeColor="textSecondary">
            Lesson content is available after access is activated.
          </ThemedText>
        </ThemedView>
        <Button
          accessibilityLabel="Open Account to learn how to pay"
          onPress={() => router.push('/(tabs)/account')}>
          Open Account
        </Button>
      </Screen>
    );
  }
  if (result.kind === 'unavailable') {
    return (
      <Screen
        title={'Lesson ' + result.lesson.lesson_number}
        subtitle={result.lesson.title}>
        <EmptyState message="Notes for this lesson are not available yet." />
      </Screen>
    );
  }

  const lesson = result.lesson;
  const content = result.content;

  return (
    <Screen
      title={'Lesson ' + lesson.lesson_number}
      subtitle={lesson.title}>
      <ThemedText type="smallBold">Notes</ThemedText>
      <MathText>{content.notes_md}</MathText>

      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">Summary</ThemedText>
        <MathText>{content.summary_md}</MathText>
      </ThemedView>

      {activityMutation.isError && (
        <>
          <ErrorState message={activityMutation.error.message} />
          <Button
            variant="secondary"
            accessibilityLabel="Try updating lesson progress again"
            disabled={activityMutation.isPending}
            onPress={() => activityMutation.mutate(lesson.id)}>
            Retry progress update
          </Button>
        </>
      )}

      {startQuiz.isError && (
        <View accessibilityRole="alert">
          <ErrorState message={startQuiz.error.message} />
        </View>
      )}
      <Button
        accessibilityLabel="Start quiz"
        disabled={startQuiz.isPending}
        onPress={() => startQuiz.mutate()}>
        {startQuiz.isPending ? 'Starting…' : 'Start quiz'}
      </Button>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
});
