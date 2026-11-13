import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { MathText } from '@/components/learner/math-text';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getQuestions, getTopics, type Question } from '@/lib/queries';

function parseMissedIds(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((item): item is string => typeof item === 'string')
      ? parsed
      : [];
  } catch {
    return [];
  }
}

function ReviewRow({ question }: { question: Question }) {
  return (
    <ThemedView type="backgroundElement" style={styles.reviewRow}>
      <MathText>{question.prompt}</MathText>
    </ThemedView>
  );
}

export default function QuizResultScreen() {
  const params = useLocalSearchParams<{
    topicId: string;
    score: string;
    total: string;
    missedIds?: string | string[];
  }>();
  const topicId = Array.isArray(params.topicId) ? params.topicId[0] ?? '' : params.topicId ?? '';
  const scoreValue = Array.isArray(params.score) ? params.score[0] : params.score;
  const totalValue = Array.isArray(params.total) ? params.total[0] : params.total;
  const score = Number(scoreValue);
  const total = Number(totalValue);
  const missedIds = parseMissedIds(params.missedIds);
  const questionsQuery = useQuery({
    queryKey: ['questions', topicId],
    queryFn: () => getQuestions(topicId),
    enabled: topicId.length > 0,
  });
  const topicsQuery = useQuery({
    queryKey: ['topics'],
    queryFn: getTopics,
  });

  if (!topicId || !Number.isFinite(score) || !Number.isFinite(total)) {
    return (
      <Screen title="Quiz result">
        <EmptyState message="The quiz result is missing some details." />
      </Screen>
    );
  }
  if (questionsQuery.isPending) {
    return (
      <Screen title="Quiz result">
        <LoadingState message="Loading your result…" />
      </Screen>
    );
  }
  if (questionsQuery.isError) {
    return (
      <Screen title="Quiz result">
        <ErrorState message={questionsQuery.error.message} />
        <Button
          accessibilityLabel="Try loading the result again"
          onPress={() => questionsQuery.refetch()}>
          Try again
        </Button>
      </Screen>
    );
  }
  if (questionsQuery.data.kind === 'locked') {
    return (
      <Screen title="Quiz result">
        <EmptyState message="Review questions are locked because access is not active." />
        <Button
          accessibilityLabel="Open Account to learn how to pay"
          onPress={() => router.push('/(tabs)/account')}>
          Open Account
        </Button>
      </Screen>
    );
  }

  const availableQuestions =
    questionsQuery.data.kind === 'available' ? questionsQuery.data.questions : [];
  const missedSet = new Set(missedIds);
  const missedQuestions = availableQuestions.filter((question) => missedSet.has(question.id));
  const topics = topicsQuery.data ?? [];
  const currentTopicIndex = topics.findIndex((topic) => topic.id === topicId);
  const nextTopic = currentTopicIndex >= 0 ? topics[currentTopicIndex + 1] : undefined;
  const emptyReviewMessage =
    missedIds.length === 0
      ? 'You answered every question correctly.'
      : 'The missed questions are not available to review right now.';

  return (
    <Screen title="Quiz result" subtitle={score + ' / ' + total} scroll={false}>
      <FlatList
        data={missedQuestions}
        keyExtractor={(question) => question.id}
        renderItem={({ item }) => <ReviewRow question={item} />}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <ThemedText type="smallBold">To review</ThemedText>
            {topicsQuery.isError && (
              <>
                <ErrorState message={topicsQuery.error.message} />
                <Button
                  variant="secondary"
                  accessibilityLabel="Try loading topics again"
                  onPress={() => topicsQuery.refetch()}>
                  Retry topics
                </Button>
              </>
            )}
          </View>
        }
        ListEmptyComponent={<EmptyState message={emptyReviewMessage} />}
        ListFooterComponent={
          <View style={styles.footer}>
            <Button
              accessibilityLabel="Retry weak questions"
              disabled={missedIds.length === 0 || missedQuestions.length === 0}
              onPress={() =>
                router.replace({
                  pathname: '/quiz/[topicId]',
                  params: { topicId, retryIds: JSON.stringify(missedIds) },
                })
              }>
              Retry weak questions
            </Button>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Go to the next topic"
              onPress={() => {
                if (nextTopic) {
                  router.replace({ pathname: '/topic/[id]', params: { id: nextTopic.id } });
                } else {
                  router.replace('/(tabs)');
                }
              }}
              style={styles.nextLink}>
              <ThemedText type="smallBold" style={styles.underline}>
                Next topic
              </ThemedText>
            </Pressable>
          </View>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  listHeader: {
    gap: Spacing.three,
    paddingBottom: Spacing.three,
  },
  listContent: {
    paddingBottom: Spacing.five,
  },
  reviewRow: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  separator: {
    height: Spacing.two,
  },
  footer: {
    gap: Spacing.three,
    paddingTop: Spacing.three,
  },
  nextLink: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: Spacing.one,
  },
  underline: {
    textDecorationLine: 'underline',
  },
});