function ScoreBoard({
  score,
  lives,
  startingLives,
  remainingTime,
  totalTime,
  difficulty
}) {
  const minutes = Math.floor(
    remainingTime / 60
  );

  const seconds = remainingTime % 60;

  const formattedTime =
    `${String(minutes).padStart(2, "0")}:` +
    `${String(seconds).padStart(2, "0")}`;

  const progress =
    (remainingTime / totalTime) * 100;

  return (
    <section className="scoreboard">
      <div className="stats timed-stats">

        <div className="stat">
          <span>Score</span>
          <h2>{score}</h2>
        </div>

        <div className="stat">
          <span>Time Remaining</span>

          <h2 className={
            remainingTime <= 15
              ? "timer-warning"
              : ""
          }>
            {formattedTime}
          </h2>
        </div>

        <div className="stat">
          <span>Difficulty</span>

          <h2 className={
            `difficulty-${difficulty}`
          }>
            {difficulty.toUpperCase()}
          </h2>
        </div>

        <div className="stat">
          <span>Lives</span>

          <div
            className="lives"
            aria-label={`${lives} lives remaining`}
          >
            {Array.from(
              { length: startingLives },
              (_, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  className={
                    index < lives
                      ? "heart active-heart"
                      : "heart lost-heart"
                  }
                >
                  ♥
                </span>
              )
            )}
          </div>
        </div>

      </div>

      <div className="progress-track">
        <div
          className={
            remainingTime <= 15
              ? "progress-fill urgent-progress"
              : "progress-fill"
          }
          style={{
            width: `${progress}%`
          }}
        />
      </div>
    </section>
  );
}

export default ScoreBoard;