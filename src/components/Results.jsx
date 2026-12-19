function Results({
  score,
  totalQuestions,
  history,
  analytics,
  sessionData,
  onRestart
}) {
  if (!analytics) return null;

  function downloadSession() {
    const data = {
      session: sessionData,
      analytics
    };

    const blob = new Blob(
      [JSON.stringify(data, null, 2)],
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

  function seconds(ms) {
    return (ms / 1000).toFixed(2);
  }

  return (
    <section className="results">
      <h1>Game Complete!</h1>

      <p>Your session performance report</p>

      <div className="final-score">
        {score}/{totalQuestions * 10}
      </div>

      <div className="result-grid">

        <div className="result-card">
          <span>Accuracy</span>
          <h2>{analytics.accuracy}%</h2>
        </div>

        <div className="result-card">
          <span>Correct Answers</span>
          <h2 className="success-text">
            {analytics.correctAnswers}
          </h2>
        </div>

        <div className="result-card">
          <span>Incorrect Answers</span>
          <h2 className="error-text">
            {analytics.incorrectAnswers}
          </h2>
        </div>

        <div className="result-card">
          <span>Average Response</span>
          <h2>
            {seconds(
              analytics.averageResponseTimeMs
            )}s
          </h2>
        </div>

        <div className="result-card">
          <span>Fastest Response</span>
          <h2>
            {seconds(
              analytics.fastestResponseMs
            )}s
          </h2>
        </div>

        <div className="result-card">
          <span>Slowest Response</span>
          <h2>
            {seconds(
              analytics.slowestResponseMs
            )}s
          </h2>
        </div>

        <div className="result-card">
          <span>Response Time Std. Dev.</span>
          <h2>
            {seconds(
              analytics.responseTimeStdDevMs
            )}s
          </h2>
        </div>

        <div className="result-card">
          <span>Consecutive Errors (Max)</span>
          <h2>
            {analytics.maxConsecutiveErrors}
          </h2>
        </div>

        <div className="result-card">
          <span>Tab Switches</span>
          <h2>{analytics.tabSwitchCount}</h2>
        </div>

        <div className="result-card">
          <span>Inactivity</span>
          <h2>
            {seconds(
              analytics.totalInactivityMs
            )}s
          </h2>
        </div>

        <div className="result-card">
          <span>Session Duration</span>
          <h2>
            {seconds(
              analytics.sessionDurationMs
            )}s
          </h2>
        </div>

      </div>

      <h2>Question Breakdown</h2>

      <div className="table-wrapper">
        <table className="results-table">
          <thead>
            <tr>
              <th>Question</th>
              <th>Result</th>
              <th>Response Time</th>
              <th>Inactivity</th>
              <th>Tab Switches</th>
            </tr>
          </thead>

          <tbody>
            {history.map(item => (
              <tr key={item.questionId}>
                <td>{item.questionNumber}</td>

                <td className={
                  item.isCorrect
                    ? "success-text"
                    : "error-text"
                }>
                  {item.isCorrect
                    ? "Correct"
                    : "Incorrect"}
                </td>

                <td>
                  {seconds(item.responseTimeMs)}s
                </td>

                <td>
                  {seconds(item.inactivityMs)}s
                </td>

                <td>{item.tabSwitchCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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