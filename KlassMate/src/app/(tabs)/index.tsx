import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { ProgressBar } from '@/components/learner/progress-bar';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getTopics, type Lesson, type Topic } from '@/lib/queries';

function errorMessage(error: Error | null) {
  return error?.message ?? 'Please try again.';
}

function findContinueLesson(topics: Topic[]) {
  const lessons = topics.flatMap((topic) =>
    topic.lessons.map((lesson) => ({ lesson, topic })),
  );
  const current =
    lessons
      .filter(({ lesson }) => lesson.status === 'in_progress')
      .sort((first, second) =>
        (second.lesson.lastActivityAt ?? '').localeCompare(first.lesson.lastActivityAt ?? ''),
      )[0] ??
    lessons.find(({ lesson }) => lesson.status !== 'done');

  return current ?? null;
}

function ContinueCard({
  lesson,
  topic,
}: {
  lesson: Lesson | null;
  topic: Topic | null;
}) {
  return (
    <ThemedView type="backgroundElement" style={styles.continueCard}>
      <ThemedText type="smallBold">Continue</ThemedText>
      {lesson && topic ? (
        <>
          <ThemedText type="default" style={styles.lessonTitle}>
            {lesson.title}
          </ThemedText>
          <ThemedText themeColor="textSecondary">
            Lesson {lesson.lessonNumber} of {topic.totalLessons}{lesson.isLocked ? ' · Locked' : ''}
          </ThemedText>
          <ProgressBar value={topic.percentComplete} label={topic.title + ' completion'} />
          <Button
            accessibilityLabel={'Resume ' + lesson.title}
            onPress={() => lesson.isLocked ? router.push('/(tabs)/account') : router.push({ pathname: '/lesson/[id]', params: { id: lesson.id } })}>
            Resume
          </Button>
        </>
      ) : (
        <ThemedText themeColor="textSecondary">
          {topic ? 'All available lessons are complete.' : 'Choose a topic to begin learning.'}
        </ThemedText>
      )}
    </ThemedView>
  );
}

function TopicRow({ topic }: { topic: Topic }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        topic.title + ', ' + topic.completedLessons + ' of ' + topic.totalLessons + ' lessons complete'
      }
      onPress={() => router.push({ pathname: '/topic/[id]', params: { id: topic.id } })}
      style={({ pressed }) => [styles.topicRow, pressed && styles.pressed]}>
      <View style={styles.topicCopy}>
        <ThemedText type="smallBold">{topic.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {topic.totalLessons} lessons · {topic.percentComplete}% complete
        </ThemedText>
      </View>
      <ProgressBar value={topic.percentComplete} label={topic.title + ' completion'} />
    </Pressable>
  );
}

export default function LearnScreen() {
  const topicsQuery = useQuery({
    queryKey: ['topics'],
    queryFn: getTopics,
  });

  if (topicsQuery.isPending) {
    return (
      <Screen title="Form 1 / Mathematics">
        <LoadingState message="Loading your lessons…" />
      </Screen>
    );
  }

  if (topicsQuery.isError) {
    return (
      <Screen title="Form 1 / Mathematics">
        <ErrorState message={errorMessage(topicsQuery.error)} />
        <Button accessibilityLabel="Try loading lessons again" onPress={() => topicsQuery.refetch()}>
          Try again
        </Button>
      </Screen>
    );
  }

  if (topicsQuery.data.length === 0) {
    return (
      <Screen title="Form 1 / Mathematics">
        <EmptyState message="Published topics will appear here when they are ready." />
      </Screen>
    );
  }

  const topics = topicsQuery.data;
  const continueEntry = findContinueLesson(topics);
  const continueTopic = continueEntry?.topic ?? topics[0] ?? null;

  return (
    <Screen title="Form 1 / Mathematics" scroll={false}>
      <FlatList
        data={topics}
        keyExtractor={(topic) => topic.id}
        renderItem={({ item }) => <TopicRow topic={item} />}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <ContinueCard
              lesson={continueEntry?.lesson ?? null}
              topic={continueTopic}
            />
            <ThemedText type="smallBold">Topics</ThemedText>
          </View>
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
  listHeader: {
    gap: Spacing.three,
    paddingBottom: Spacing.three,
  },
  continueCard: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  lessonTitle: {
    fontWeight: '700',
  },
  listContent: {
    paddingBottom: Spacing.five,
  },
  topicRow: {
    minHeight: 72,
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  topicCopy: {
    gap: Spacing.one,
  },
  separator: {
    height: 1,
  },
  pressed: {
    opacity: 0.72,
  },
});
