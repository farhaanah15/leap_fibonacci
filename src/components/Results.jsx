import AssessmentReport from "./AssessmentReport.jsx";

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
      label: "Median Response",
      value: seconds(analytics.medianResponseTimeMs)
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
      label: "Tab Hide Events",
      value: analytics.tabSwitchCount
    },
    {
      label: "Visible No-input Gaps",
      value: seconds(analytics.totalInactivityMs)
    }
  ];

  const missedQuestions = [
    ...sessionData.questions.filter(item => !item.isCorrect),
    ...(sessionData.unfinishedQuestion ? [sessionData.unfinishedQuestion] : [])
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

      <AssessmentReport assessment={analytics.assessment} />

      {missedQuestions.length > 0 && (
        <details className="missed-review">
          <summary>Review missed or unfinished questions ({missedQuestions.length})</summary>
          {missedQuestions.map(item => (
            <article key={item.questionId}>
              <h3>Question {item.questionNumber} · {item.difficulty}</h3>
              <p className="review-sequence">{item.displayedSequence.join(" · ")}</p>
              <p>
                {item.status === "unanswered"
                  ? "Not answered."
                  : `Your selection: ${item.selectedValue}.`}
                {" "}The incorrect number was {item.displayedSequence[item.incorrectIndex]};
                {" "}it should be <strong>{item.correctValue}</strong>.
              </p>
            </article>
          ))}
        </details>
      )}

      <h2>Session statistics</h2>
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

      <div className="table-wrapper" tabIndex={0} role="region" aria-label="Performance by difficulty, scroll for more columns">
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
      <p className="assessment-muted">
        No-input gaps are visible intervals of 5 seconds or more with no pointer or keyboard input.
        A player may be thinking during these gaps; they are not used in the assessment.
      </p>

      <div className="table-wrapper" tabIndex={0} role="region" aria-label="Question breakdown, scroll for more columns">
        <table className="results-table">
          <thead>
            <tr>
              <th>Question</th>
              <th>Difficulty</th>
              <th>Result</th>
              <th>Points</th>
              <th>Elapsed response</th>
              <th>Visible response</th>
              <th>Tab hidden</th>
              <th>No-input gaps</th>
              <th>Tab hides</th>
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
                  {seconds(item.visibleResponseTimeMs)}
                </td>
                <td>{seconds(item.hiddenMs)}</td>
                <td>{seconds(item.inactivityMs)}</td>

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
          {" "}Elapsed time: {seconds(sessionData.unfinishedQuestion.elapsedMs)}.
          {" "}Visible time: {seconds(sessionData.unfinishedQuestion.visibleResponseTimeMs)}.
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