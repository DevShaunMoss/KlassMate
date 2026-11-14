import { useMutation, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/learner/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/learner/data-states';
import { MathText } from '@/components/learner/math-text';
import { ProgressBar } from '@/components/learner/progress-bar';
import { QuizOption } from '@/components/learner/quiz-option';
import { Screen } from '@/components/learner/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import {
  getQuestions,
  saveAttempt,
  type AnswerOptionKey,
  type AttemptFeedback,
  type Question,
} from '@/lib/queries';
import { calculateQuizScore, type QuizQuestionResult } from '@/lib/quiz-logic';

function parseIds(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((item): item is string => typeof item === 'string')
      ? parsed
      : null;
  } catch {
    return null;
  }
}

function goToResult(
  topicId: string,
  score: ReturnType<typeof calculateQuizScore>,
) {
  router.replace({
    pathname: '/quiz/result',
    params: {
      topicId,
      score: String(score.correct),
      total: String(score.total),
      missedIds: JSON.stringify(score.missedQuestionIds),
    },
  });
}

function optionState(
  option: AnswerOptionKey,
  selected: AnswerOptionKey | null,
  feedback: AttemptFeedback | undefined,
) {
  if (!feedback) {
    return undefined;
  }
  if (option === feedback.correctOption) {
    return 'correct' as const;
  }
  if (option === selected && !feedback.isCorrect) {
    return 'selected_wrong' as const;
  }
  return undefined;
}

export default function QuizScreen() {
  const params = useLocalSearchParams<{ topicId: string; retryIds?: string | string[] }>();
  const topicId = Array.isArray(params.topicId) ? params.topicId[0] ?? '' : params.topicId ?? '';
  const retryIds = parseIds(params.retryIds);
  const questionsQuery = useQuery({
    queryKey: ['questions', topicId],
    queryFn: () => getQuestions(topicId),
    enabled: topicId.length > 0,
  });
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<AnswerOptionKey | null>(null);
  const [results, setResults] = useState<QuizQuestionResult[]>([]);
  const answerMutation = useMutation({
    mutationFn: (answer: { questionId: string; option: AnswerOptionKey }) =>
      saveAttempt(answer.questionId, answer.option),
  });

  const questions = useMemo(() => {
    if (!questionsQuery.data || questionsQuery.data.kind !== 'available') {
      return [];
    }
    if (!retryIds) {
      return questionsQuery.data.questions;
    }
    const retrySet = new Set(retryIds);
    return questionsQuery.data.questions.filter((question) => retrySet.has(question.id));
  }, [questionsQuery.data, retryIds]);

  if (!topicId) {
    return (
      <Screen>
        <EmptyState message="This quiz link is missing its topic ID." />
      </Screen>
    );
  }
  if (questionsQuery.isPending) {
    return (
      <Screen>
        <LoadingState message="Loading quiz…" />
      </Screen>
    );
  }
  if (questionsQuery.isError) {
    return (
      <Screen>
        <ErrorState message={questionsQuery.error.message} />
        <Button accessibilityLabel="Try loading the quiz again" onPress={() => questionsQuery.refetch()}>
          Try again
        </Button>
      </Screen>
    );
  }
  if (questionsQuery.data.kind === 'locked') {
    return (
      <Screen title="Quiz">
        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText type="smallBold">Locked</ThemedText>
          <ThemedText themeColor="textSecondary">
            Quiz questions are available after access is activated.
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
  if (questionsQuery.data.kind === 'empty' || questions.length === 0) {
    return (
      <Screen title="Quiz">
        <EmptyState message="There are no quiz questions available for this topic yet." />
        <Button
          variant="secondary"
          accessibilityLabel="Return to this topic"
          onPress={() => router.replace({ pathname: '/topic/[id]', params: { id: topicId } })}>
          Return to topic
        </Button>
      </Screen>
    );
  }

  const question: Question = questions[questionIndex] ?? questions[0]!;
  const feedback = answerMutation.data;
  const isLastQuestion = questionIndex === questions.length - 1;

  function goToNextQuestion() {
    if (!feedback) {
      return;
    }
    const nextResults = [...results, { questionId: question.id, isCorrect: feedback.isCorrect }];

    if (isLastQuestion) {
      goToResult(topicId, calculateQuizScore(nextResults));
      return;
    }

    setResults(nextResults);
    setQuestionIndex((current) => current + 1);
    setSelectedOption(null);
    answerMutation.reset();
  }

  return (
    <Screen title="Quiz">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Exit quiz and return to the topic"
        onPress={() => router.replace({ pathname: '/topic/[id]', params: { id: topicId } })}
        style={styles.exitLink}>
        <ThemedText type="smallBold" style={styles.underline}>
          Exit
        </ThemedText>
      </Pressable>

      <ThemedText type="smallBold">
        Question {questionIndex + 1} of {questions.length}
      </ThemedText>
      <ProgressBar
        value={((questionIndex + 1) / questions.length) * 100}
        label={'Question ' + (questionIndex + 1) + ' of ' + questions.length}
        showPercent={false}
      />
      <ThemedView type="backgroundElement" style={styles.questionCard}>
        <MathText>{question.prompt}</MathText>
      </ThemedView>

      <View style={styles.options}>
        {question.options.map((option) => (
          <QuizOption
            key={option.key}
            letter={option.key}
            text={option.text}
            selected={selectedOption === option.key}
            disabled={answerMutation.isSuccess || answerMutation.isPending}
            state={optionState(option.key, selectedOption, feedback)}
            onPress={() => setSelectedOption(option.key)}
          />
        ))}
      </View>

      {answerMutation.isError && (
        <View accessibilityRole="alert">
          <ErrorState message={answerMutation.error.message} />
        </View>
      )}

      {feedback && (
        <ThemedView type="backgroundElement" style={styles.solutionCard}>
          <ThemedText type="smallBold">
            {feedback.isCorrect ? 'Correct' : 'Not quite'}
          </ThemedText>
          <MathText>{feedback.workedSolution}</MathText>
        </ThemedView>
      )}

      {feedback ? (
        <Button
          accessibilityLabel={isLastQuestion ? 'See quiz result' : 'Next question'}
          onPress={goToNextQuestion}>
          {isLastQuestion ? 'See result' : 'Next question'}
        </Button>
      ) : (
        <Button
          accessibilityLabel="Check answer"
          disabled={selectedOption === null || answerMutation.isPending}
          onPress={() => {
            if (selectedOption) {
              answerMutation.mutate({ questionId: question.id, option: selectedOption });
            }
          }}>
          {answerMutation.isPending ? 'Checking…' : 'Check answer'}
        </Button>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  exitLink: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: Spacing.one,
  },
  underline: {
    textDecorationLine: 'underline',
  },
  questionCard: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  options: {
    gap: Spacing.two,
  },
  solutionCard: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  card: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
});