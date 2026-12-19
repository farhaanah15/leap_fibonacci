import { useRef, useEffect } from "react";

export default function useSessionTracker() {
  const sessionRef = useRef(null);
  const questionRef = useRef(null);
  const lastActivityRef = useRef(performance.now());

  const inactivityThreshold = 5000;

  function startSession() {
    const sessionId = crypto.randomUUID();

    sessionRef.current = {
      sessionId,
      startedAt: new Date().toISOString(),
      startTime: performance.now(),
      tabSwitchCount: 0,
      inactivityEvents: [],
      questions: []
    };

    questionRef.current = null;
    lastActivityRef.current = performance.now();

    return sessionId;
  }

  function startQuestion(question, questionNumber) {
    const now = performance.now();

    questionRef.current = {
      questionId: question.id,
      questionNumber,
      presentedAt: new Date().toISOString(),
      startTime: now,
      tabSwitchCount: 0,
      inactivityMs: 0,
      answered: false
    };

    lastActivityRef.current = now;
  }

  function recordInactivity(now) {
    const session = sessionRef.current;
    const question = questionRef.current;

    if (!session || !question || question.answered) {
      return;
    }

    const duration = now - lastActivityRef.current;

    if (duration >= inactivityThreshold) {
      question.inactivityMs += duration;

      session.inactivityEvents.push({
        questionId: question.questionId,
        questionNumber: question.questionNumber,
        timestamp: new Date().toISOString(),
        durationMs: Math.round(duration)
      });
    }

    lastActivityRef.current = now;
  }

  function recordAnswer(question, selectedIndex) {
    const session = sessionRef.current;
    const currentQuestion = questionRef.current;

    if (
      !session ||
      !currentQuestion ||
      currentQuestion.answered
    ) {
      return null;
    }

    const now = performance.now();

    recordInactivity(now);

    currentQuestion.answered = true;

    const result = {
      sessionId: session.sessionId,
      questionId: question.id,
      questionNumber: currentQuestion.questionNumber,
      gameMode: "incorrect_number",
      difficulty: 1,

      originalSequence: question.originalSequence,
      displayedSequence: question.displayedSequence,

      selectedIndex,
      selectedValue:
        question.displayedSequence[selectedIndex],

      incorrectIndex: question.incorrectIndex,
      incorrectValue: question.incorrectValue,
      correctValue: question.correctValue,

      isCorrect:
        selectedIndex === question.incorrectIndex,

      responseTimeMs: Math.round(
        now - currentQuestion.startTime
      ),

      inactivityMs: Math.round(
        currentQuestion.inactivityMs
      ),

      tabSwitchCount:
        currentQuestion.tabSwitchCount,

      questionPresentedAt:
        currentQuestion.presentedAt,

      answeredAt: new Date().toISOString()
    };

    session.questions.push(result);

    return result;
  }

  function endSession() {
    const session = sessionRef.current;

    if (!session) return null;

    const {
      startTime,
      ...sessionData
    } = session;

    const result = {
      ...sessionData,
      endedAt: new Date().toISOString(),

      durationMs: Math.round(
        performance.now() - startTime
      )
    };

    sessionRef.current = null;
    questionRef.current = null;

    return result;
  }

  useEffect(() => {
    function handleActivity() {
      recordInactivity(performance.now());
    }

    function handleVisibilityChange() {
      if (
        document.hidden &&
        sessionRef.current
      ) {
        sessionRef.current.tabSwitchCount += 1;

        if (
          questionRef.current &&
          !questionRef.current.answered
        ) {
          questionRef.current.tabSwitchCount += 1;
        }
      }
    }

    window.addEventListener(
      "pointermove",
      handleActivity
    );

    window.addEventListener(
      "pointerdown",
      handleActivity
    );

    window.addEventListener(
      "keydown",
      handleActivity
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      window.removeEventListener(
        "pointermove",
        handleActivity
      );

      window.removeEventListener(
        "pointerdown",
        handleActivity
      );

      window.removeEventListener(
        "keydown",
        handleActivity
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, []);

  return {
    startSession,
    startQuestion,
    recordAnswer,
    endSession
  };
}