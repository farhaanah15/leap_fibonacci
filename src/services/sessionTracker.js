// Browser-independent session recorder. All durations use a monotonic clock.
export const QUIET_GAP_MS = 5000;

// crypto.randomUUID only exists on https or localhost, so fall back on plain http (e.g. a LAN address)
function makeId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const hex = n => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("");
  return `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`;
}

export function createSessionTracker({
  now = () => performance.now(),
  wallNow = () => Date.now(),
  newId = makeId
} = {}) {
  let session = null;
  let current = null;

  function advance() {
    if (!session) return null;
    const time = Math.max(session.lastTick, Math.min(now(), session.deadline));
    if (session.hidden) {
      const elapsed = time - session.lastTick;
      session.hiddenMs += elapsed;
      if (current && !current.answered) current.hiddenMs += elapsed;
    }
    session.lastTick = time;
    return time;
  }

  function timestamp(time) {
    return new Date(session.wallStart + time - session.startTime).toISOString();
  }

  // A quiet gap is NOT evidence of distraction; a player can think without input.
  // Only visible, unanswered question intervals are included.
  function flushQuietGap(time) {
    if (!current || current.answered || session.hidden) return;
    const duration = time - current.lastInputAt;
    if (duration >= QUIET_GAP_MS) {
      current.inactivityMs += duration;
      session.inactivityEvents.push({
        questionId: current.question.id,
        questionNumber: current.questionNumber,
        timestamp: timestamp(time),
        durationMs: Math.round(duration)
      });
    }
    current.lastInputAt = time;
  }

  function startSession(config, initiallyHidden = false) {
    const startTime = now();
    const wallStart = wallNow();
    current = null;
    session = {
      sessionId: newId(),
      config: { ...config },
      startedAt: new Date(wallStart).toISOString(),
      startTime,
      wallStart,
      deadline: startTime + config.durationSeconds * 1000,
      lastTick: startTime,
      hidden: initiallyHidden,
      hiddenMs: 0,
      tabSwitchCount: 0,
      inactivityEvents: [],
      questions: []
    };
    return session.sessionId;
  }

  function startQuestion(question, questionNumber) {
    if (!session || current?.question.id === question.id ||
        (current && !current.answered)) return;
    const time = advance();
    current = {
      question,
      questionNumber,
      startTime: time,
      presentedAt: timestamp(time),
      lastInputAt: time,
      hiddenMs: 0,
      inactivityMs: 0,
      tabSwitchCount: 0,
      answered: false
    };
  }

  function noteActivity() {
    if (!session) return;
    flushQuietGap(advance());
  }

  function noteVisibility(hidden) {
    if (!session) return;
    const time = advance();
    if (hidden === session.hidden) return;
    if (hidden) {
      flushQuietGap(time);
      session.tabSwitchCount += 1;
      if (current && !current.answered) current.tabSwitchCount += 1;
    } else if (current && !current.answered) {
      current.lastInputAt = time;
    }
    session.hidden = hidden;
  }

  function timing(time) {
    const responseTimeMs = Math.round(time - current.startTime);
    const hiddenMs = Math.min(responseTimeMs, Math.round(current.hiddenMs));
    return {
      responseTimeMs,
      hiddenMs,
      visibleResponseTimeMs: responseTimeMs - hiddenMs,
      inactivityMs: Math.min(responseTimeMs - hiddenMs, Math.round(current.inactivityMs)),
      tabSwitchCount: current.tabSwitchCount,
      questionPresentedAt: current.presentedAt,
      presentedOffsetMs: Math.round(current.startTime - session.startTime)
    };
  }

  function recordAnswer(question, selectedIndex, livesRemaining) {
    if (!session || !current || current.answered ||
        current.question.id !== question.id ||
        !Number.isInteger(selectedIndex) || selectedIndex < 0 ||
        selectedIndex >= question.displayedSequence.length) return null;
    const time = advance();
    if (time >= session.deadline) return null;
    flushQuietGap(time);
    const isCorrect = selectedIndex === question.incorrectIndex;
    const result = {
      sessionId: session.sessionId,
      questionId: question.id,
      questionNumber: current.questionNumber,
      gameMode: question.gameMode,
      difficulty: question.difficulty,
      pointsAwarded: isCorrect ? question.points : 0,
      errorMagnitude: question.errorMagnitude,
      errorRatio: question.errorRatio,
      originalSequence: question.originalSequence,
      displayedSequence: question.displayedSequence,
      selectedIndex,
      selectedValue: question.displayedSequence[selectedIndex],
      incorrectIndex: question.incorrectIndex,
      incorrectValue: question.incorrectValue,
      correctValue: question.correctValue,
      isCorrect,
      ...timing(time),
      livesBeforeAnswer: livesRemaining,
      livesAfterAnswer: isCorrect ? livesRemaining : Math.max(0, livesRemaining - 1),
      answeredAt: timestamp(time),
      answeredOffsetMs: Math.round(time - session.startTime)
    };
    current.answered = true;
    session.questions.push(result);
    return result;
  }

  function endSession(endReason, livesRemaining) {
    if (!session) return null;
    const time = advance();
    flushQuietGap(time);
    let unfinishedQuestion = null;
    if (current && !current.answered) {
      const { question } = current;
      unfinishedQuestion = {
        questionId: question.id,
        questionNumber: current.questionNumber,
        difficulty: question.difficulty,
        displayedSequence: question.displayedSequence,
        incorrectIndex: question.incorrectIndex,
        correctValue: question.correctValue,
        ...timing(time),
        elapsedMs: Math.round(time - current.startTime),
        status: "unanswered"
      };
    }
    const durationMs = Math.round(time - session.startTime);
    const hiddenMs = Math.min(durationMs, Math.round(session.hiddenMs));
    const result = {
      schemaVersion: 2,
      sessionId: session.sessionId,
      config: session.config,
      startedAt: session.startedAt,
      endedAt: timestamp(time),
      durationMs,
      hiddenMs,
      visibleDurationMs: durationMs - hiddenMs,
      tabSwitchCount: session.tabSwitchCount,
      inactivityEvents: session.inactivityEvents,
      questions: session.questions,
      endReason,
      livesRemaining,
      unfinishedQuestion
    };
    session = null;
    current = null;
    return result;
  }

  return { startSession, startQuestion, recordAnswer, endSession, noteActivity, noteVisibility };
}
