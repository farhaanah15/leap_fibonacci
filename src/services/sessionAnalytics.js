export function calculateSessionAnalytics(session) {
  const questions = session.questions;
  const totalQuestions = questions.length;

  if (totalQuestions === 0) return null;

  const correctAnswers = questions.filter(
    question => question.isCorrect
  ).length;

  const responseTimes = questions.map(
    question => question.responseTimeMs
  );

  const averageResponseTime =
    responseTimes.reduce(
      (sum, time) => sum + time,
      0
    ) / totalQuestions;

  const variance =
    responseTimes.reduce(
      (sum, time) =>
        sum + Math.pow(time - averageResponseTime, 2),
      0
    ) / totalQuestions;

  const responseTimeStdDev = Math.sqrt(variance);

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

  const totalInactivity = questions.reduce(
    (sum, question) => sum + question.inactivityMs,
    0
  );

  return {
    totalQuestions,
    correctAnswers,
    incorrectAnswers:
      totalQuestions - correctAnswers,

    score: correctAnswers * 10,

    accuracy: Number(
      ((correctAnswers / totalQuestions) * 100)
        .toFixed(2)
    ),

    averageResponseTimeMs:
      Math.round(averageResponseTime),

    fastestResponseMs:
      Math.min(...responseTimes),

    slowestResponseMs:
      Math.max(...responseTimes),

    responseTimeStdDevMs:
      Math.round(responseTimeStdDev),

    maxConsecutiveErrors,

    totalInactivityMs: totalInactivity,

    tabSwitchCount: session.tabSwitchCount,

    sessionDurationMs: session.durationMs
  };
}