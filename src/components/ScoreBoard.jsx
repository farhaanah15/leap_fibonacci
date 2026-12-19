function ScoreBoard({
  score,
  questionNumber,
  totalQuestions,
  answeredCount
}) {
  const progress =
    (answeredCount / totalQuestions) * 100;

  return (
    <section className="scoreboard">
      <div className="stats">
        <div className="stat">
          <span>Score</span>
          <h2>{score}</h2>
        </div>

        <div className="stat">
          <span>Question</span>
          <h2>
            {questionNumber}/{totalQuestions}
          </h2>
        </div>

        <div className="stat">
          <span>Difficulty</span>
          <h2>Easy</h2>
        </div>
      </div>

      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>
    </section>
  );
}

export default ScoreBoard;