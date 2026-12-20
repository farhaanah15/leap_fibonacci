import { assessPerformance, median } from "./performanceAssessment.js";

export function calculateSessionAnalytics(session) {
  const questions = session.questions;
  const totalQuestions = questions.length;

  const correctAnswers = questions.filter(
    question => question.isCorrect
  ).length;

  const responseTimes = questions.map(
    question => question.responseTimeMs
  );

  const averageResponseTime = totalQuestions
    ? responseTimes.reduce(
        (sum, time) => sum + time, 0
      ) / totalQuestions
    : null;

  const variance = totalQuestions
    ? responseTimes.reduce(
        (sum, time) =>
          sum + Math.pow(
            time - averageResponseTime, 2
          ),
        0
      ) / totalQuestions
    : null;

  let consecutiveErrors = 0;
  let maxConsecutiveErrors = 0;

  questions.forEach(question => {
    if (!question.isCorrect) {
      consecutiveErrors++;

      maxConsecutiveErrors = Math.max(
        consecutiveErrors,
        maxConsecutiveErrors
      );
    } else {
      consecutiveErrors = 0;
    }
  });

  const byDifficulty = {};

  for (const level of [
    "easy",
    "medium",
    "hard"
  ]) {
    const items = questions.filter(
      question => question.difficulty === level
    );

    const correct = items.filter(
      question => question.isCorrect
    ).length;

    byDifficulty[level] = {
      answered: items.length,
      correct,
      incorrect: items.length - correct,

      accuracy: items.length
        ? Number(
            ((correct / items.length) * 100)
              .toFixed(2)
          )
        : null,

      averageResponseTimeMs: items.length
        ? Math.round(
            items.reduce(
              (sum, question) =>
                sum + question.responseTimeMs,
              0
            ) / items.length
          )
        : null,

      score: items.reduce(
        (sum, question) =>
          sum + question.pointsAwarded,
        0
      )
    };
  }

  return {
    totalQuestions,
    correctAnswers,

    incorrectAnswers:
      totalQuestions - correctAnswers,

    score: questions.reduce(
      (sum, question) =>
        sum + question.pointsAwarded,
      0
    ),

    accuracy: totalQuestions
      ? Number(
          ((correctAnswers / totalQuestions) * 100)
            .toFixed(2)
        )
      : null,

    averageResponseTimeMs:
      averageResponseTime === null
        ? null
        : Math.round(averageResponseTime),

    medianResponseTimeMs: totalQuestions
      ? Math.round(median(responseTimes))
      : null,

    assessment: assessPerformance(session),

    fastestResponseMs: totalQuestions
      ? Math.min(...responseTimes)
      : null,

    slowestResponseMs: totalQuestions
      ? Math.max(...responseTimes)
      : null,

    responseTimeStdDevMs: variance === null
      ? null
      : Math.round(Math.sqrt(variance)),

    maxConsecutiveErrors,

    totalInactivityMs: questions.reduce(
      (sum, question) =>
        sum + question.inactivityMs,
      0
    ) + (session.unfinishedQuestion?.inactivityMs ?? 0),

    tabSwitchCount: session.tabSwitchCount,

    sessionDurationMs: session.durationMs,

    livesRemaining: session.livesRemaining,

    endReason: session.endReason,

    byDifficulty
  };
}