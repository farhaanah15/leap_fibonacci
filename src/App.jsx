import { useState, useRef, useEffect } from "react";

import { generateQuestion } from "./engine/questionGenerator";

import GameBoard from "./components/GameBoard";
import ScoreBoard from "./components/ScoreBoard";
import Results from "./components/Results";

import useSessionTracker from "./hooks/useSessionTracker";

import {
  calculateSessionAnalytics
} from "./services/sessionAnalytics";

import "./App.css";

const TOTAL_QUESTIONS = 10;

function App() {
  const tracker = useSessionTracker();

  const [question, setQuestion] = useState(
    () => generateQuestion()
  );

  const [questionNumber, setQuestionNumber] = useState(1);
  const [score, setScore] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [history, setHistory] = useState([]);
  const [gameOver, setGameOver] = useState(false);

  const [sessionData, setSessionData] = useState(null);
  const [analytics, setAnalytics] = useState(null);

  const answerLocked = useRef(false);
  const sessionStarted = useRef(false);

  useEffect(() => {
    if (!sessionStarted.current) {
      tracker.startSession();
      sessionStarted.current = true;
    }

    tracker.startQuestion(
      question,
      questionNumber
    );

    answerLocked.current = false;

  }, [question.id, questionNumber]);

  function handleAnswer(index) {
    if (answerLocked.current || gameOver) return;

    const result = tracker.recordAnswer(
      question,
      index
    );

    if (!result) return;

    answerLocked.current = true;

    setSelectedIndex(index);

    if (result.isCorrect) {
      setScore(previous => previous + 10);
    }

    setHistory(previous => [
      ...previous,
      result
    ]);

    console.log("Question result:", result);
  }

  function handleNext() {
    if (!answerLocked.current) return;

    if (questionNumber >= TOTAL_QUESTIONS) {
      const completedSession = tracker.endSession();

      const sessionAnalytics =
        calculateSessionAnalytics(completedSession);

      setSessionData(completedSession);
      setAnalytics(sessionAnalytics);

      console.log(
        "Complete session:",
        completedSession
      );

      console.log(
        "Session analytics:",
        sessionAnalytics
      );

      setGameOver(true);
      return;
    }

    setQuestion(generateQuestion());

    setQuestionNumber(
      previous => previous + 1
    );

    setSelectedIndex(null);
  }

  function handleRestart() {
    sessionStarted.current = false;

    setQuestion(generateQuestion());
    setQuestionNumber(1);
    setScore(0);
    setSelectedIndex(null);
    setHistory([]);
    setGameOver(false);

    setSessionData(null);
    setAnalytics(null);

    answerLocked.current = false;
  }

  return (
    <main className="app-container">
      {gameOver ? (
        <Results
          score={score}
          totalQuestions={TOTAL_QUESTIONS}
          history={history}
          analytics={analytics}
          sessionData={sessionData}
          onRestart={handleRestart}
        />
      ) : (
        <>
          <header className="game-header">
            <h1>FibDetect</h1>
            <p>Numerical Pattern Challenge</p>
          </header>

          <ScoreBoard
            score={score}
            questionNumber={questionNumber}
            totalQuestions={TOTAL_QUESTIONS}
            answeredCount={history.length}
          />

          <GameBoard
            question={question}
            selectedIndex={selectedIndex}
            onAnswer={handleAnswer}
            onNext={handleNext}
            isLastQuestion={
              questionNumber === TOTAL_QUESTIONS
            }
          />
        </>
      )}
    </main>
  );
}

export default App;