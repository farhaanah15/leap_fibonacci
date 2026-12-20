import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback
} from "react";

import { generateQuestion } from "./engine/questionGenerator";

import {
  GAME_CONFIG,
  getDifficulty
} from "./engine/gameConfig";

import GameBoard from "./components/GameBoard";
import ScoreBoard from "./components/ScoreBoard";
import Results from "./components/Results";

import useSessionTracker from "./hooks/useSessionTracker";

import {
  calculateSessionAnalytics
} from "./services/sessionAnalytics";

import "./App.css";

const TOTAL_TIME = GAME_CONFIG.durationSeconds;
const STARTING_LIVES = GAME_CONFIG.startingLives;

function App() {
  const {
    startSession,
    startQuestion,
    recordAnswer,
    endSession
  } = useSessionTracker();

  const [status, setStatus] = useState("ready");

  const [question, setQuestion] = useState(null);
  const [questionNumber, setQuestionNumber] = useState(1);

  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(STARTING_LIVES);

  const [remainingTime, setRemainingTime] =
    useState(TOTAL_TIME);

  const [selectedIndex, setSelectedIndex] =
    useState(null);

  const [sessionData, setSessionData] =
    useState(null);

  const answerLocked = useRef(true);
  const activeRef = useRef(false);
  const deadlineRef = useRef(0);
  const livesRef = useRef(STARTING_LIVES);

  // END GAME
  const finishGame = useCallback(
    (reason) => {
      if (!activeRef.current) return;

      activeRef.current = false;
      answerLocked.current = true;

      if (reason === "time_up") {
        setRemainingTime(0);
      }

      const completedSession = endSession(
        reason,
        livesRef.current
      );

      setSessionData(completedSession);
      setStatus("finished");
    },
    [endSession]
  );

  // COUNTDOWN TIMER
  useEffect(() => {
    if (status !== "playing") return;

    function updateTimer() {
      if (!activeRef.current) return;

      const remaining = Math.max(
        0,
        deadlineRef.current - performance.now()
      );

      setRemainingTime(
        Math.ceil(remaining / 1000)
      );

      if (remaining <= 0) {
        finishGame("time_up");
      }
    }

    updateTimer();

    const interval = window.setInterval(
      updateTimer,
      100
    );

    document.addEventListener(
      "visibilitychange",
      updateTimer
    );

    return () => {
      window.clearInterval(interval);

      document.removeEventListener(
        "visibilitychange",
        updateTimer
      );
    };

  }, [status, finishGame]);

  // START QUESTION TRACKING
  useLayoutEffect(() => {
    if (
      status !== "playing" ||
      !question ||
      !activeRef.current
    ) {
      return;
    }

    startQuestion(
      question,
      questionNumber
    );

    answerLocked.current = false;

  }, [
    status,
    question,
    questionNumber,
    startQuestion
  ]);

  // START GAME
  function handleStart() {
    if (activeRef.current) return;

    const firstQuestion =
      generateQuestion("easy");

    deadlineRef.current =
      performance.now() + TOTAL_TIME * 1000;

    startSession(GAME_CONFIG);

    livesRef.current = STARTING_LIVES;

    activeRef.current = true;
    answerLocked.current = true;

    setQuestion(firstQuestion);
    setQuestionNumber(1);

    setScore(0);
    setLives(STARTING_LIVES);
    setRemainingTime(TOTAL_TIME);

    setSelectedIndex(null);
    setSessionData(null);

    setStatus("playing");
  }

  // HANDLE ANSWER
  function handleAnswer(index) {
    if (
      !activeRef.current ||
      answerLocked.current ||
      selectedIndex !== null
    ) {
      return;
    }

    if (performance.now() >= deadlineRef.current) {
      finishGame("time_up");
      return;
    }

    const result = recordAnswer(
      question,
      index,
      livesRef.current
    );

    if (!result) return;

    answerLocked.current = true;

    setSelectedIndex(index);

    if (result.isCorrect) {
      setScore(
        previous =>
          previous + result.pointsAwarded
      );
    } else {
      livesRef.current = Math.max(
        0,
        livesRef.current - 1
      );

      setLives(livesRef.current);

      if (livesRef.current === 0) {
        finishGame("no_lives");
      }
    }
  }

  // NEXT QUESTION
  function handleNext() {
    if (
      !activeRef.current ||
      !answerLocked.current ||
      selectedIndex === null
    ) {
      return;
    }

    const now = performance.now();

    if (now >= deadlineRef.current) {
      finishGame("time_up");
      return;
    }

    const elapsedSeconds =
      TOTAL_TIME -
      (deadlineRef.current - now) / 1000;

    const difficulty =
      getDifficulty(elapsedSeconds);

    setQuestion(
      generateQuestion(difficulty)
    );

    setQuestionNumber(
      previous => previous + 1
    );

    setSelectedIndex(null);
  }

  // HOME SCREEN
  if (status === "ready") {
    return (
      <main className="app-container">
        <section className="start-screen">
          <h1>FibDetect</h1>

          <p>Numerical Pattern Challenge</p>

          <div className="instructions">
            <h2>How to Play</h2>

            <p>
              Identify the incorrect number
              in each Fibonacci sequence.
            </p>

            <p>
              You have {TOTAL_TIME} seconds
              and {STARTING_LIVES} lives.
            </p>

            <p>
              Each incorrect answer costs
              one life.
            </p>

            <p>
              Difficulty progresses from
              Easy to Medium to Hard.
            </p>

            <p>
              Answer as many questions
              as possible!
            </p>
          </div>

          <p className="tracking-notice">
            During play, answer timing, accuracy and tab visibility are
            recorded on this device for your performance report. Nothing
            is uploaded. You can export the results after the game.
          </p>

          <button
            className="primary-button"
            onClick={handleStart}
          >
            Start Game
          </button>
        </section>
      </main>
    );
  }

  // RESULTS SCREEN
  if (status === "finished" && sessionData) {
    const analytics =
      calculateSessionAnalytics(sessionData);

    return (
      <main className="app-container">
        <Results
          analytics={analytics}
          sessionData={sessionData}
          onRestart={handleStart}
        />
      </main>
    );
  }

  // GAME SCREEN
  return (
    <main className="app-container">
      <header className="game-header">
        <h1>FibDetect</h1>
        <p>Numerical Pattern Challenge</p>
      </header>

      <ScoreBoard
        score={score}
        lives={lives}
        startingLives={STARTING_LIVES}
        remainingTime={remainingTime}
        totalTime={TOTAL_TIME}
        difficulty={question.difficulty}
      />

      <p className="question-counter">
        Question {questionNumber}
      </p>

      <GameBoard
        question={question}
        selectedIndex={selectedIndex}
        onAnswer={handleAnswer}
        onNext={handleNext}
        isLastQuestion={false}
      />
    </main>
  );
}

export default App;