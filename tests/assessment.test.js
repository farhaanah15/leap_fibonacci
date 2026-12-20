import { test } from "node:test";
import assert from "node:assert/strict";
import { createSessionTracker } from "../src/services/sessionTracker.js";
import { assessPerformance, median } from "../src/services/performanceAssessment.js";
import { calculateSessionAnalytics } from "../src/services/sessionAnalytics.js";
import { generateQuestion } from "../src/engine/questionGenerator.js";

const config = { durationSeconds: 180, startingLives: 3 };

function setup() {
  let clock = 0;
  let ids = 0;
  const tracker = createSessionTracker({
    now: () => clock,
    wallNow: () => Date.UTC(2026, 0, 1),
    newId: () => "session-" + ++ids
  });
  return { tracker, tick: n => { clock += n; } };
}
function question(id = "q1") {
  return {
    id, difficulty: "easy", gameMode: "incorrect_number", points: 10,
    originalSequence: [5, 8, 13, 21, 34, 55],
    displayedSequence: [5, 9, 13, 21, 34, 55],
    incorrectIndex: 1, incorrectValue: 9, correctValue: 8,
    errorMagnitude: 1, errorRatio: 0.125
  };
}

test("elapsed timing excludes review and tab hidden time from visible question time", () => {
  const { tracker, tick } = setup();
  tracker.startSession(config);
  const q = question();
  tracker.startQuestion(q, 1);
  tick(6000);
  tracker.noteVisibility(true);
  tick(4000);
  tracker.noteVisibility(false);
  tick(2000);
  const result = tracker.recordAnswer(q, 1, 3);
  assert.equal(result.responseTimeMs, 12000);
  assert.equal(result.visibleResponseTimeMs, 8000);
  assert.equal(result.hiddenMs, 4000);
  assert.equal(result.inactivityMs, 6000);
  assert.equal(result.tabSwitchCount, 1);
  assert.equal(result.pointsAwarded, 10);
  assert.equal(result.livesAfterAnswer, 3);
  assert.equal(tracker.recordAnswer(q, 1, 3), null);

  tick(1000);
  tracker.noteVisibility(true);
  tick(2000);
  tracker.noteVisibility(false);
  tick(1000);
  const q2 = question("q2");
  tracker.startQuestion(q2, 2);
  tick(4000);
  tracker.recordAnswer(q2, 0, 3);
  const session = tracker.endSession("no_lives", 2);
  assert.equal(session.durationMs, 20000);
  assert.equal(session.hiddenMs, 6000);
  assert.equal(session.visibleDurationMs, 14000);
  assert.equal(session.tabSwitchCount, 2);
  assert.equal(session.questions[1].tabSwitchCount, 0);
  assert.ok(session.questions[1].isCorrect === false);
  const analytics = calculateSessionAnalytics(session);
  assert.equal(analytics.assessment.visibleQuestionMs, 12000);
  assert.equal(analytics.assessment.visibleReviewAndTransitionMs, 2000);
  assert.equal(analytics.score, 10);
});

test("an unanswered question is saved and timeout is capped despite background throttling", () => {
  const { tracker, tick } = setup();
  tracker.startSession(config);
  tracker.startQuestion(question(), 1);
  tick(10000);
  tracker.noteVisibility(true);
  tick(200000);
  const session = tracker.endSession("time_up", 3);
  assert.equal(session.durationMs, 180000);
  assert.equal(session.hiddenMs, 170000);
  assert.equal(session.questions.length, 0);
  assert.equal(session.unfinishedQuestion.elapsedMs, 180000);
  assert.equal(session.unfinishedQuestion.visibleResponseTimeMs, 10000);
  assert.equal(session.unfinishedQuestion.inactivityMs, 10000);
  const analytics = calculateSessionAnalytics(session);
  assert.equal(analytics.accuracy, null);
  assert.equal(analytics.incorrectAnswers, 0);
  assert.equal(analytics.totalInactivityMs, 10000);
  assert.equal(analytics.assessment.completedVisibleMs, 0);
  assert.equal(analytics.assessment.visibleQuestionMs, 10000);
  assert.equal(tracker.endSession("time_up", 3), null);
});

test("quiet thinking is measured separately and input resets the gap", () => {
  const { tracker, tick } = setup();
  tracker.startSession(config);
  const q = question();
  tracker.startQuestion(q, 1);
  tick(2000);
  tracker.noteActivity();
  tick(5000);
  tracker.noteActivity();
  tick(1000);
  const r = tracker.recordAnswer(q, 1, 3);
  assert.equal(r.responseTimeMs, 8000);
  assert.equal(r.inactivityMs, 5000);
  const session = tracker.endSession("no_lives", 2);
  assert.equal(session.inactivityEvents.length, 1);
  assert.equal(session.inactivityEvents[0].durationMs, 5000);
});

test("duplicate question start does not reset timer, and restart clears state", () => {
  const { tracker, tick } = setup();
  const first = tracker.startSession(config);
  const q = question();
  tracker.startQuestion(q, 1);
  tick(1000);
  tracker.startQuestion(q, 1);
  tick(1000);
  assert.equal(tracker.recordAnswer(q, 0, 1).responseTimeMs, 2000);
  tracker.endSession("no_lives", 0);
  const second = tracker.startSession(config);
  assert.notEqual(first, second);
  tracker.startQuestion(q, 1);
  tick(3000);
  const pending = tracker.endSession("time_up", 3);
  assert.equal(pending.questions.length, 0);
  assert.equal(pending.unfinishedQuestion.elapsedMs, 3000);
});

function rows(times, level = "easy", correct = []) {
  return times.map((t, i) => ({
    questionId: level + i, questionNumber: i + 1, difficulty: level,
    visibleResponseTimeMs: t, responseTimeMs: t, hiddenMs: 0, tabSwitchCount: 0,
    isCorrect: correct[i] ?? true, inactivityMs: 0, pointsAwarded: 10
  }));
}

function session(questions) {
  const durationMs = questions.reduce((sum, q) => sum + q.responseTimeMs, 0);
  return { questions, unfinishedQuestion: null, durationMs, visibleDurationMs: durationMs,
    hiddenMs: 0, tabSwitchCount: 0, livesRemaining: 3, endReason: "time_up" };
}

test("median is robust to an outlier and variability is withheld for small samples", () => {
  assert.equal(median([1000, 1200, 35000]), 1200);
  const a = assessPerformance(session(rows([1000, 1200, 35000])));
  assert.equal(a.levels[0].medianCorrectResponseMs, 1200);
  assert.equal(a.levels[0].relativeMedianDeviationPercent, null);
  assert.equal(a.levels[0].trend, null);
});

test("same-level stable, slowing and improving speed comparisons", () => {
  const stable = assessPerformance(session(rows([1000, 1100, 1200, 1000, 1100, 1200])));
  assert.equal(stable.levels[0].trend.direction, "stable");
  const slow = assessPerformance(session(rows([1000, 1000, 1000, 1500, 1500, 1500])));
  assert.equal(slow.levels[0].trend.direction, "slower");
  assert.equal(slow.levels[0].trend.responseTimeChangePercent, 50);
  const fast = assessPerformance(session(rows([2000, 2000, 2000, 1000, 1000, 1000])));
  assert.equal(fast.levels[0].trend.direction, "improvement");
  assert.equal(fast.levels[0].trend.responseTimeChangePercent, -50);
});

test("accuracy decline is detected even when later speed cannot be estimated", () => {
  const a = assessPerformance(session(rows(
    [1000, 1000, 1000, 750, 750, 750], "easy",
    [true, true, true, true, false, false]
  )));
  assert.equal(a.levels[0].trend.direction, "decline");
  assert.equal(a.levels[0].trend.accuracyChangePP, -66.7);
  assert.equal(a.levels[0].trend.responseTimeChangePercent, null);
});

test("different difficulty levels are not compared as attention decline", () => {
  const a = assessPerformance(session([
    ...rows([1000, 1000, 1000], "easy"),
    ...rows([10000, 10000, 10000], "hard")
  ]));
  assert.equal(a.levels.every(level => level.trend === null), true);
  assert.match(a.heading, /Not enough/);
});

test("interrupted questions excluded and no-input gaps never influence descriptor", () => {
  const q = rows([1000, 1000, 1000, 1000, 1000, 1000, 10000]);
  q[6].hiddenMs = 9000;
  q[6].tabSwitchCount = 1;
  const a = assessPerformance(session(q));
  assert.equal(a.levels[0].excludedAnswers, 1);
  assert.equal(a.levels[0].trend.direction, "stable");
  const quiet = assessPerformance(session(q.map(item => ({ ...item, inactivityMs: 5000 }))));
  assert.deepEqual(quiet.levels, a.levels);
  assert.equal(quiet.heading, a.heading);
});

test("all wrong answers produce no correct-response speed estimate", () => {
  const a = assessPerformance(session(rows([1000, 1000, 1000], "easy", [false, false, false])));
  assert.equal(a.levels[0].medianCorrectResponseMs, null);
  assert.equal(a.strengths.length, 0);
  assert.ok(a.recommendations.length);
});

test("generated sequences preserve baseline rules at all difficulty levels", () => {
  for (const level of ["easy", "medium", "hard"]) {
    for (let i = 0; i < 50; i++) {
      const q = generateQuestion(level);
      const changed = q.originalSequence.filter((value, j) => value !== q.displayedSequence[j]);
      assert.equal(changed.length, 1);
      assert.notEqual(q.displayedSequence[q.incorrectIndex], q.correctValue);
      assert.equal(q.originalSequence[q.incorrectIndex], q.correctValue);
    }
  }
});
