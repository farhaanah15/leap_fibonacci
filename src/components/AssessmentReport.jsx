function seconds(ms) {
  return ms == null ? "—" : `${(ms / 1000).toFixed(1)}s`;
}

function percent(value) {
  return value == null ? "—" : `${value}%`;
}

function signed(value, unit) {
  return value == null
    ? "—"
    : `${value > 0 ? "+" : ""}${value}${unit}`;
}

function TrendComparison({ level }) {
  const trend = level.trend;
  if (!trend) {
    return (
      <p className="assessment-muted">
        {level.comparableAnswers === 0
          ? "No comparable answers recorded."
          : `Need at least 6 comparable answers here; recorded ${level.comparableAnswers}.`}
      </p>
    );
  }

  return (
    <>
      <p className="trend-description">{trend.descriptor}</p>
      <div className="trend-comparison">
        <div>
          <span className="assessment-muted">Early · {trend.answersPerHalf} answers</span>
          <strong>{percent(trend.earlyAccuracyPercent)} accurate</strong>
          <div className="accuracy-track" aria-hidden="true">
            <div style={{ width: `${trend.earlyAccuracyPercent}%` }} />
          </div>
          <span>{seconds(trend.earlyMedianCorrectMs)} median correct time</span>
        </div>
        <div>
          <span className="assessment-muted">Late · {trend.answersPerHalf} answers</span>
          <strong>{percent(trend.lateAccuracyPercent)} accurate</strong>
          <div className="accuracy-track" aria-hidden="true">
            <div style={{ width: `${trend.lateAccuracyPercent}%` }} />
          </div>
          <span>{seconds(trend.lateMedianCorrectMs)} median correct time</span>
        </div>
      </div>
      <p className="assessment-muted">
        Accuracy change: {signed(trend.accuracyChangePP, " pp")}
        {" · "}Correct response time change: {signed(trend.responseTimeChangePercent, "%")}
        {trend.responseTimeChangePercent == null && " (too few correct answers in one or both halves)"}
      </p>
    </>
  );
}

export default function AssessmentReport({ assessment }) {
  return (
    <section className="assessment-panel" aria-labelledby="assessment-title">
      <header>
        <h2 id="assessment-title">Attention &amp; Task Performance</h2>
        <p className="assessment-muted">A session-based report of timing, accuracy and sustained performance.</p>
      </header>

      <div className="assessment-summary">
        <h3>{assessment.heading}</h3>
        <p>{assessment.descriptor}</p>
      </div>

      <h3>Observed task time</h3>
      <div className="assessment-time-grid">
        <div>
          <span>Visible question time</span>
          <strong>{seconds(assessment.visibleQuestionMs)}</strong>
          <small>Includes the unfinished question, if any</small>
        </div>
        <div>
          <span>Answered question time</span>
          <strong>{seconds(assessment.completedVisibleMs)}</strong>
          <small>Visible time on submitted questions</small>
        </div>
        <div>
          <span>Review / transition time</span>
          <strong>{seconds(assessment.visibleReviewAndTransitionMs)}</strong>
          <small>Visible time outside open questions</small>
        </div>
        <div>
          <span>Tab hidden time</span>
          <strong>{seconds(assessment.hiddenMs)}</strong>
          <small>Time the game was not visible</small>
        </div>
      </div>
      <p className="assessment-muted">
        Game visible for {seconds(assessment.visibleDurationMs)} in total.
        Visible time does not mean the player was attentive throughout.
      </p>

      <h3>Early vs. late performance</h3>
      <p className="assessment-muted">
        Each difficulty is analysed separately. Questions interrupted by a hidden tab
        are excluded from comparisons. Speed uses correct answers only.
      </p>
      <div className="assessment-levels">
        {assessment.levels.map(level => (
          <article key={level.level} className="assessment-level">
            <div className="assessment-level-head">
              <h4 className={`difficulty-${level.level}`}>
                {level.level[0].toUpperCase() + level.level.slice(1)}
              </h4>
              <span>{level.comparableAnswers}/{level.answered} comparable answers</span>
            </div>
            {level.answered > 0 && (
              <div className="assessment-level-metrics">
                <div>
                  <span>Median correct time</span>
                  <strong>{seconds(level.medianCorrectResponseMs)}</strong>
                  <small>{level.comparableCorrectAnswers} correct answers</small>
                </div>
                <div>
                  <span>Typical relative variation</span>
                  <strong>{percent(level.relativeMedianDeviationPercent)}</strong>
                  <small>{level.relativeMedianDeviationPercent == null
                    ? "Requires 4 comparable correct answers"
                    : "Median deviation from typical time"}</small>
                </div>
              </div>
            )}
            <TrendComparison level={level} />
          </article>
        ))}
      </div>

      {assessment.strengths.length > 0 && (
        <>
          <h3>Strengths demonstrated</h3>
          <ul>{assessment.strengths.map(text => <li key={text}>{text}</li>)}</ul>
        </>
      )}
      <h3>How to improve</h3>
      <ul>{assessment.recommendations.map(text => <li key={text}>{text}</li>)}</ul>
      <details className="assessment-method">
        <summary>How to interpret this report</summary>
        <p>
          The algorithm compares equally sized early and late groups within each level
          (at least 6 uninterrupted answers). It flags accuracy changes of at least 20
          percentage points or median correct response time changes of at least 20%.
          Each half needs at least 2 correct answers for speed comparison.
          The variation measure is 100 × median absolute deviation / median correct time.
        </p>
        <ul>{assessment.limitations.map(text => <li key={text}>{text}</li>)}</ul>
      </details>
      <p className="assessment-note">
        This report describes performance in the game, not a validated attention-span or aptitude assessment.
      </p>
    </section>
  );
}
