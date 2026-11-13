import { useQuery } from '@tanstack/react-query';
import { FlatList, StyleSheet, View } from 'react-native';

import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { ProgressBar } from '@/components/learner/progress-bar';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getTopics, getTopicProgress, type TopicProgress } from '@/lib/queries';

function statusFor(progress: TopicProgress) {
  if (progress.totalLessons === 0 || progress.completedLessons === 0) {
    return 'Not started';
  }
  if (progress.percentComplete >= 80) {
    return 'Strong';
  }
  if (progress.percentComplete < 40) {
    return 'Needs work';
  }
  return 'Building';
}

function TopicProgressRow({ progress, title }: { progress: TopicProgress; title: string }) {
  return (
    <ThemedView type="backgroundElement" style={styles.topicCard}>
      <View style={styles.topicHeader}>
        <ThemedText type="smallBold">{title}</ThemedText>
        <ThemedText type="smallBold">{statusFor(progress)}</ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {progress.completedLessons} of {progress.totalLessons} lessons complete
      </ThemedText>
      <ProgressBar value={progress.percentComplete} label={title + ' progress'} />
    </ThemedView>
  );
}

export default function ProgressScreen() {
  const topicsQuery = useQuery({
    queryKey: ['topics'],
    queryFn: getTopics,
  });
  const progressQuery = useQuery({
    queryKey: ['topic-progress'],
    queryFn: getTopicProgress,
  });

  if (topicsQuery.isPending || progressQuery.isPending) {
    return (
      <Screen title="Progress">
        <LoadingState message="Loading your progress…" />
      </Screen>
    );
  }
  if (topicsQuery.isError || progressQuery.isError) {
    const message = topicsQuery.error?.message ?? progressQuery.error?.message;

    return (
      <Screen title="Progress">
        <ErrorState message={message} />
        <Button
          accessibilityLabel="Try loading your progress again"
          onPress={() => {
            void Promise.all([topicsQuery.refetch(), progressQuery.refetch()]);
          }}>
          Try again
        </Button>
      </Screen>
    );
  }

  const topics = topicsQuery.data;
  const progressRows = progressQuery.data;
  if (topics.length === 0 || progressRows.length === 0) {
    return (
      <Screen title="Progress">
        <EmptyState message="Progress will appear after published topics are available." />
      </Screen>
    );
  }

  const totalLessons = progressRows.reduce((total, row) => total + row.totalLessons, 0);
  const completedLessons = progressRows.reduce((total, row) => total + row.completedLessons, 0);
  const overallPercent =
    totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);
  const topicById = new Map(topics.map((topic) => [topic.id, topic]));

  return (
    <Screen title="Progress" scroll={false}>
      <FlatList
        data={progressRows}
        keyExtractor={(item) => item.topicId}
        renderItem={({ item }) => (
          <TopicProgressRow
            progress={item}
            title={topicById.get(item.topicId)?.title ?? 'Topic'}
          />
        )}
        ListHeaderComponent={
          <ThemedView type="backgroundElement" style={styles.overallCard}>
            <ThemedText type="smallBold">Overall</ThemedText>
            <ThemedText>
              {completedLessons} of {totalLessons} lessons complete
            </ThemedText>
            <ProgressBar value={overallPercent} label="Overall lesson progress" />
          </ThemedView>
        }
        ItemSeparatorComponent={Separator}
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
  overallCard: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    marginBottom: Spacing.three,
  },
  topicCard: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  topicHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  listContent: {
    paddingBottom: Spacing.five,
  },
  separator: {
    height: Spacing.two,
  },
});