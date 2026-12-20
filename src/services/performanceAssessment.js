// Descriptive, within-session comparisons; not normative aptitude or attention scores.
export const ASSESSMENT_CONFIG = {
  minTrendAnswers: 6,
  minCorrectPerHalf: 2,
  minConsistencyAnswers: 4,
  accuracyChangeThresholdPP: 20,
  speedChangeThresholdPercent: 20,
  variabilityThresholdPercent: 30
};

const LEVELS = ["easy", "medium", "hard"];

function round(value, decimals = 0) {
  return value == null ? null : Number(value.toFixed(decimals));
}

export function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function accuracy(items) {
  return items.length ? items.filter(q => q.isCorrect).length / items.length * 100 : null;
}

function correctTimes(items) {
  return items.filter(q => q.isCorrect).map(q => q.visibleResponseTimeMs);
}

// Hidden-tab questions remain in the game totals, but are excluded from timing
// comparisons because their observed task conditions differ.
function comparable(q) {
  return q.hiddenMs === 0 && q.tabSwitchCount === 0 &&
    Number.isFinite(q.visibleResponseTimeMs) && q.visibleResponseTimeMs > 0;
}

function analyzeLevel(questions, level) {
  const all = questions.filter(q => q.difficulty === level);
  const items = all.filter(comparable);
  const times = correctTimes(items);
  const typicalTime = median(times);
  const mad = typicalTime == null
    ? null : median(times.map(t => Math.abs(t - typicalTime)));
  const variability = times.length >= ASSESSMENT_CONFIG.minConsistencyAnswers && typicalTime > 0
    ? 100 * mad / typicalTime : null;
  const base = {
    level,
    answered: all.length,
    comparableAnswers: items.length,
    excludedAnswers: all.length - items.length,
    comparableCorrectAnswers: times.length,
    medianCorrectResponseMs: round(typicalTime),
    relativeMedianDeviationPercent: round(variability, 1),
    trend: null
  };
  if (items.length < ASSESSMENT_CONFIG.minTrendAnswers) return base;

  // Compare equally sized chronological halves (discard middle observation if odd).
  const half = Math.floor(items.length / 2);
  const early = items.slice(0, half);
  const late = items.slice(-half);
  const earlyAccuracy = accuracy(early);
  const lateAccuracy = accuracy(late);
  const accuracyDelta = lateAccuracy - earlyAccuracy;
  const earlyTimes = correctTimes(early);
  const lateTimes = correctTimes(late);
  const earlyMedian = median(earlyTimes);
  const lateMedian = median(lateTimes);
  const timingAvailable = earlyTimes.length >= ASSESSMENT_CONFIG.minCorrectPerHalf &&
    lateTimes.length >= ASSESSMENT_CONFIG.minCorrectPerHalf && earlyMedian > 0;
  const speedDelta = timingAvailable ? (lateMedian - earlyMedian) / earlyMedian * 100 : null;
  const { accuracyChangeThresholdPP: a, speedChangeThresholdPercent: s } = ASSESSMENT_CONFIG;

  let descriptor;
  let direction = "mixed";
  if (accuracyDelta <= -a) {
    direction = "decline";
    descriptor = speedDelta !== null && speedDelta <= -s
      ? "Later answers were faster but less accurate."
      : "Accuracy was lower in the later part of this level.";
  } else if (accuracyDelta >= a) {
    direction = "improvement";
    descriptor = speedDelta !== null && speedDelta >= s
      ? "Accuracy improved with more time spent on later correct answers."
      : "Accuracy improved in the later part of this level.";
  } else if (speedDelta !== null && speedDelta >= s) {
    direction = "slower";
    descriptor = "Accuracy changed little, while later correct answers took longer.";
  } else if (speedDelta !== null && speedDelta <= -s) {
    direction = "improvement";
    descriptor = "Later correct answers were faster with similar accuracy.";
  } else if (timingAvailable) {
    direction = "stable";
    descriptor = "Accuracy and typical correct response time stayed similar.";
  } else {
    direction = "limited";
    descriptor = "Accuracy changed little; too few correct answers to compare speed.";
  }

  return {
    ...base,
    trend: {
      answersPerHalf: half,
      earlyCorrect: earlyTimes.length,
      lateCorrect: lateTimes.length,
      earlyAccuracyPercent: round(earlyAccuracy, 1),
      lateAccuracyPercent: round(lateAccuracy, 1),
      accuracyChangePP: round(accuracyDelta, 1),
      earlyMedianCorrectMs: timingAvailable ? round(earlyMedian) : null,
      lateMedianCorrectMs: timingAvailable ? round(lateMedian) : null,
      responseTimeChangePercent: round(speedDelta, 1),
      direction,
      descriptor
    }
  };
}

export function assessPerformance(session) {
  const questions = session.questions;
  const pending = session.unfinishedQuestion;
  const completedVisibleMs = questions.reduce((sum, q) =>
    sum + (q.visibleResponseTimeMs ?? q.responseTimeMs), 0);
  const visibleQuestionMs = completedVisibleMs + (pending?.visibleResponseTimeMs ?? 0);
  const visibleDurationMs = session.visibleDurationMs ?? session.durationMs;
  const levels = LEVELS.map(level => analyzeLevel(questions, level));
  const trends = levels.filter(level => level.trend);
  const usable = trends.filter(level => level.trend.direction !== "limited");
  const declines = usable.filter(level => ["decline", "slower"].includes(level.trend.direction));
  const improvements = usable.filter(level => level.trend.direction === "improvement");
  const stable = usable.filter(level => level.trend.direction === "stable");
  const consistency = levels.filter(level => level.relativeMedianDeviationPercent !== null);
  const variable = consistency.filter(level =>
    level.relativeMedianDeviationPercent >= ASSESSMENT_CONFIG.variabilityThresholdPercent);
  const accuracyPercent = accuracy(questions);
  const recommendations = [];
  const strengths = [];

  let heading, descriptor;
  if (usable.length === 0) {
    heading = "Not enough evidence for a sustained-performance comparison";
    descriptor = "There are too few comparable same-difficulty answers or correct responses to identify a sustained-performance trend. This does not indicate poor attention.";
    recommendations.push("Repeat the game or use longer, fixed-difficulty practice blocks to collect enough comparable answers.");
  } else if (declines.length && improvements.length) {
    heading = "Mixed performance across the session";
    descriptor = "Some same-level comparisons improved, while others slowed or became less accurate. Pattern complexity and practice may also contribute.";
  } else if (declines.length) {
    heading = "Later performance slowed or became less accurate";
    descriptor = "Within at least one difficulty level, later answers took longer or were less accurate. This is a task-performance observation, not proof of lost focus.";
  } else if (improvements.length) {
    heading = "Performance improved during play";
    descriptor = "Later answers became more accurate or faster at similar accuracy within at least one difficulty level.";
  } else {
    heading = "Similar performance within comparable levels";
    descriptor = "Early and late answers showed similar accuracy and typical response times within the difficulty levels with enough data.";
  }

  if (stable.length) {
    strengths.push("Maintained similar accuracy and typical response time in " +
      stable.map(level => level.level).join(", ") + " questions.");
  }
  if (improvements.length) {
    strengths.push("Improved speed or accuracy during " +
      improvements.map(level => level.level).join(", ") + " questions.");
  }
  if (questions.length >= 4 && accuracyPercent >= 80) {
    strengths.push("Answered " + round(accuracyPercent, 1) + "% of attempted sequences correctly in this session.");
  }
  if (declines.length) {
    recommendations.push("Practise a short block at " + declines.map(level => level.level).join(" and ") +
      " difficulty, then extend the block while checking that both accuracy and response pace stay similar.");
  }
  if (variable.length) {
    recommendations.push("Response times varied within " + variable.map(level => level.level).join(" and ") +
      " difficulty. Use a repeatable method: check consecutive sums, identify the outlier, then confirm your choice.");
  }
  const errorLevels = LEVELS.filter(level => {
    const items = questions.filter(q => q.difficulty === level);
    return items.length >= 3 && accuracy(items) < 75;
  });
  if (errorLevels.length) {
    recommendations.push("Review incorrect " + errorLevels.join(" and ") +
      " sequences without a timer before practising speed.");
  } else if (questions.some(q => !q.isCorrect)) {
    recommendations.push("Review missed questions and verify the sum of each adjacent pair before selecting a number.");
  }
  if (session.hiddenMs > 0 || session.tabSwitchCount > 0) {
    recommendations.push("The game was hidden during play. Try a repeat session with the game visible so timing comparisons are easier to interpret.");
  }
  if (pending) {
    recommendations.push("One question was unfinished. Review that sequence without a timer; it was not counted as an incorrect answer.");
  }
  if (recommendations.length === 0) {
    recommendations.push("Repeat the challenge at comparable difficulty and gradually increase practice duration while preserving accuracy.");
  }

  return {
    version: "1.0",
    config: { ...ASSESSMENT_CONFIG },
    heading,
    descriptor,
    strengths,
    recommendations,
    levels,
    visibleDurationMs,
    completedVisibleMs,
    visibleQuestionMs,
    visibleReviewAndTransitionMs: Math.max(0, visibleDurationMs - visibleQuestionMs),
    hiddenMs: session.hiddenMs ?? null,
    limitations: [
      "Visible task time is not a measurement of attention span. Looking at a visible tab, thinking quietly, or taking a long time does not establish attention or distraction.",
      "Difficulty increases during this game. Comparisons are made within a difficulty level, not across levels; randomly generated sequences still differ in complexity.",
      "Thresholds are illustrative rules, not validated norms. This report describes this session only; it must not be used to diagnose, rank, select or reject people."
    ]
  };
}
