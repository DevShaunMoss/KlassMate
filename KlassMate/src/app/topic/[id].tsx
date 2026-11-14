import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { ProgressBar } from '@/components/learner/progress-bar';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getTopic, type Lesson, type Topic } from '@/lib/queries';

function statusText(lesson: Lesson) {
  if (lesson.isLocked) {
    return 'Locked';
  }
  if (lesson.status === 'done') {
    return 'Done';
  }
  if (lesson.status === 'in_progress') {
    return 'In progress';
  }
  return 'Not started';
}

function continueLesson(topic: Topic) {
  return (
    topic.lessons
      .filter((lesson) => lesson.status === 'in_progress')
      .sort((first, second) =>
        (second.lastActivityAt ?? '').localeCompare(first.lastActivityAt ?? ''),
      )[0] ??
    topic.lessons.find((lesson) => lesson.status !== 'done') ??
    [...topic.lessons].reverse()[0] ??
    null
  );
}

function LessonRow({ lesson }: { lesson: Lesson }) {
  const locked = lesson.isLocked;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={lesson.title + ', ' + statusText(lesson)}
      onPress={() => {
        if (locked) {
          router.push('/(tabs)/account');
        } else {
          router.push({ pathname: '/lesson/[id]', params: { id: lesson.id } });
        }
      }}
      style={({ pressed }) => [
        styles.lessonRow,
        pressed && styles.pressed,
      ]}>
      <View style={styles.lessonCopy}>
        <ThemedText type="smallBold">
          Lesson {lesson.lessonNumber}: {lesson.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {statusText(lesson)}
        </ThemedText>
      </View>
    </Pressable>
  );
}

export default function TopicScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const topicId = Array.isArray(params.id) ? params.id[0] ?? '' : params.id ?? '';
  const topicQuery = useQuery({
    queryKey: ['topic', topicId],
    queryFn: () => getTopic(topicId),
    enabled: topicId.length > 0,
  });

  if (!topicId) {
    return (
      <Screen>
        <EmptyState message="This topic link is missing its ID." />
      </Screen>
    );
  }
  if (topicQuery.isPending) {
    return (
      <Screen>
        <LoadingState message="Loading topic…" />
      </Screen>
    );
  }
  if (topicQuery.isError) {
    return (
      <Screen>
        <ErrorState message={topicQuery.error.message} />
        <Button accessibilityLabel="Try loading this topic again" onPress={() => topicQuery.refetch()}>
          Try again
        </Button>
      </Screen>
    );
  }
  if (!topicQuery.data) {
    return (
      <Screen>
        <EmptyState message="This topic is not available." />
      </Screen>
    );
  }

  const topic = topicQuery.data;
  const nextLesson = continueLesson(topic);

  return (
    <Screen
      title={topic.title}
      subtitle={topic.totalLessons + ' lessons · ' + topic.percentComplete + '% complete'}
      scroll={false}>
      <FlatList
        data={topic.lessons}
        keyExtractor={(lesson) => lesson.id}
        renderItem={({ item }) => <LessonRow lesson={item} />}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <ProgressBar
              value={topic.percentComplete}
              label={topic.title + ' completion'}
            />
          </View>
        }
        ListEmptyComponent={
          <ThemedView type="backgroundElement" style={styles.emptyCard}>
            <EmptyState message="No published lessons are available in this topic yet." />
          </ThemedView>
        }
        ListFooterComponent={
          <View style={styles.footer}>
            {topic.lessons.some((lesson) => lesson.isLocked) && (
              <ThemedText type="small" themeColor="textSecondary">
                Locked lessons are available after access is activated.
              </ThemedText>
            )}
            {nextLesson && (
              <Button
                accessibilityLabel={'Continue lesson ' + nextLesson.lessonNumber}
                onPress={() => nextLesson.isLocked ? router.push('/(tabs)/account') : router.push({ pathname: '/lesson/[id]', params: { id: nextLesson.id } })}>
                Continue lesson {nextLesson.lessonNumber}
              </Button>
            )}
            {topic.lessons.length > 0 && !nextLesson && (
              <Button
                accessibilityLabel="Open Account to learn about lesson access"
                onPress={() => router.push('/(tabs)/account')}>
                Open Account
              </Button>
            )}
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
    paddingBottom: Spacing.three,
  },
  listContent: {
    paddingBottom: Spacing.five,
  },
  lessonRow: {
    minHeight: 64,
    justifyContent: 'center',
    paddingVertical: Spacing.two,
  },
  lessonCopy: {
    gap: Spacing.one,
  },
  separator: {
    height: 1,
  },
  footer: {
    gap: Spacing.three,
    paddingTop: Spacing.four,
  },
  emptyCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  pressed: {
    opacity: 0.72,
  },
});
