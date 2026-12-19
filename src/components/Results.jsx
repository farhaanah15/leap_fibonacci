function Results({
  analytics,
  sessionData,
  onRestart
}) {
  function seconds(ms) {
    return ms == null
      ? "—"
      : `${(ms / 1000).toFixed(2)}s`;
  }

  function accuracy(value) {
    return value == null
      ? "—"
      : `${value}%`;
  }

  function downloadSession() {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            session: sessionData,
            analytics
          },
          null,
          2
        )
      ],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;

    link.download =
      `session_${sessionData.sessionId}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  const metrics = [
    {
      label: "Questions Answered",
      value: analytics.totalQuestions
    },
    {
      label: "Correct Answers",
      value: analytics.correctAnswers
    },
    {
      label: "Incorrect Answers",
      value: analytics.incorrectAnswers
    },
    {
      label: "Accuracy",
      value: accuracy(analytics.accuracy)
    },
    {
      label: "Lives Remaining",
      value: analytics.livesRemaining
    },
    {
      label: "Session Duration",
      value: seconds(analytics.sessionDurationMs)
    },
    {
      label: "Average Response",
      value: seconds(analytics.averageResponseTimeMs)
    },
    {
      label: "Fastest Response",
      value: seconds(analytics.fastestResponseMs)
    },
    {
      label: "Slowest Response",
      value: seconds(analytics.slowestResponseMs)
    },
    {
      label: "Response Time Std. Dev.",
      value: seconds(analytics.responseTimeStdDevMs)
    },
    {
      label: "Maximum Error Streak",
      value: analytics.maxConsecutiveErrors
    },
    {
      label: "Tab Switches",
      value: analytics.tabSwitchCount
    },
    {
      label: "Inactivity",
      value: seconds(analytics.totalInactivityMs)
    }
  ];

  return (
    <section className="results">
      <h1>Game Over!</h1>

      <div className="end-reason">
        {analytics.endReason === "time_up"
          ? "Time is up!"
          : "You have lost all three lives!"}
      </div>

      <div className="final-score">
        {analytics.score}
      </div>

      <p>Total Points</p>

      <div className="result-grid">
        {metrics.map(metric => (
          <div
            className="result-card"
            key={metric.label}
          >
            <span>{metric.label}</span>
            <h2>{metric.value}</h2>
          </div>
        ))}
      </div>

      <h2>Performance by Difficulty</h2>

      <div className="table-wrapper">
        <table className="results-table">
          <thead>
            <tr>
              <th>Level</th>
              <th>Answered</th>
              <th>Correct</th>
              <th>Accuracy</th>
              <th>Avg. Time</th>
              <th>Points</th>
            </tr>
          </thead>

          <tbody>
            {Object.entries(
              analytics.byDifficulty
            ).map(([level, data]) => (
              <tr key={level}>
                <td>{level.toUpperCase()}</td>
                <td>{data.answered}</td>
                <td>{data.correct}</td>
                <td>{accuracy(data.accuracy)}</td>
                <td>
                  {seconds(
                    data.averageResponseTimeMs
                  )}
                </td>
                <td>{data.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Question Breakdown</h2>

      <div className="table-wrapper">
        <table className="results-table">
          <thead>
            <tr>
              <th>Question</th>
              <th>Difficulty</th>
              <th>Result</th>
              <th>Points</th>
              <th>Response</th>
              <th>Inactivity</th>
              <th>Tab Switches</th>
              <th>Lives</th>
            </tr>
          </thead>

          <tbody>
            {sessionData.questions.map(item => (
              <tr key={item.questionId}>
                <td>{item.questionNumber}</td>
                <td>{item.difficulty}</td>

                <td className={
                  item.isCorrect
                    ? "success-text"
                    : "error-text"
                }>
                  {item.isCorrect
                    ? "Correct"
                    : "Incorrect"}
                </td>

                <td>{item.pointsAwarded}</td>

                <td>
                  {seconds(item.responseTimeMs)}
                </td>

                <td>
                  {seconds(item.inactivityMs)}
                </td>

                <td>{item.tabSwitchCount}</td>
                <td>{item.livesAfterAnswer}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sessionData.unfinishedQuestion && (
        <p className="end-reason">
          Question{" "}
          {sessionData.unfinishedQuestion.questionNumber}
          {" "}was not answered before the game ended.
        </p>
      )}

      <button
        className="secondary-button"
        onClick={downloadSession}
      >
        Export Session Data
      </button>

      <button
        className="primary-button"
        onClick={onRestart}
      >
        Play Again
      </button>
    </section>
  );
}

export default Results;