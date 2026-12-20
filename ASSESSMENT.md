# FibDetect — task performance module

This adds a descriptive session report to the existing Fibonacci sequence game. The original three-minute timer, three lives, scoring, progression (easy / medium / hard) and question rules are unchanged.

## Run the project

Use a Node.js version compatible with the existing Vite dependencies (Node 24 was used for testing).

```bash
npm ci
npm run dev
```

Open the local URL from the terminal. Play until the timer expires or all lives are lost; the report appears at game over. Expand the review section to revisit missed or unfinished sequences. Use **Export Session Data** to download the session and analysis as JSON. Use **Play Again** to start a fresh session. No backend, account, external AI API or database is required.

```bash
npm test
npm run lint
npm run build
```

## Data capture

The monotonic browser clock measures durations; ISO timestamps are derived from the wall-clock session start. Each submitted question keeps its sequence, selected and correct index, correctness, difficulty, points, response duration and answer time.

- Elapsed response time = answer time minus question presentation time.
- Visible response time = elapsed response time minus document-hidden time.
- Visible question time = sum of visible times for submitted questions plus time spent on the final unanswered question.
- Visible review/transition time = visible session duration minus visible question time.
- Tab hide events count when the document becomes hidden, not necessarily switching tabs or losing focus.
- A no-input gap is an interval of at least five seconds without pointer/keyboard input while an unanswered question is visible. Multiple gaps are recorded separately. Quiet thinking is normal, so this is **not** used by the performance algorithm.
- The unfinished question is retained separately, never counted as an incorrect answer. Timeout duration is capped at the configured limit.

## Algorithm

The scoring and recommendations are deterministic statistical rules, not machine learning or a validated psychometric assessment. No population benchmark is used.

### 1. Accuracy and timing

The original statistics remain: accuracy = correct answers / submitted answers × 100, plus points, average/median response time, fastest/slowest elapsed response, standard deviation, error streak and per-difficulty statistics. Accuracy and score include all submitted answers.

### 2. Comparable question filtering

Group questions by their original difficulty. For timing/within-level comparisons, exclude any question with hidden-tab time or a tab-hide event, or missing/zero visible response time. Correct response time uses correct answers only, preventing fast incorrect guesses from appearing as fast correct performance. Retain excluded questions and wrong answers in full raw session statistics.

### 3. Within-level consistency

For each difficulty, calculate the median visible response time among comparable correct answers. If there are at least four such answers, calculate robust relative variation:

```
MAD = median(abs(responseTime - medianResponseTime))
relativeVariation = 100 * MAD / medianResponseTime
```

This is descriptive variability, not an attention score. The prototype suggests repeatable problem-solving practice if relative variation is 30% or more.

### 4. Sustained task performance

For each difficulty with at least six comparable answers, use equally sized chronological early and late groups (discard the middle answer if the count is odd).

```
accuracyChangePP = lateAccuracyPercent - earlyAccuracyPercent
timeChangePercent = 100 * (lateMedianCorrectTime - earlyMedianCorrectTime)
                         / earlyMedianCorrectTime
```

Calculate time change only if both groups contain at least two correct answers. The illustrative thresholds are 20 percentage points of accuracy and 20% of response time. Prioritize a substantial accuracy change; otherwise compare median response times. Mixed trends are reported when different levels show improvement and slowing/decline. Insufficient samples are explicitly shown instead of labeling a person.

Example: Six comparable easy questions, all answered correctly, with visible response times of 2, 2, 2, 3, 3, 3 seconds. Accuracy remains 100%; median time moves from 2 to 3 seconds (+50%). The descriptor says later correct answers took longer at similar accuracy. It does **not** infer distraction or reduced ability.

### 5. Recommendations

Rule-based feedback suggests reviewing missed sequences, building a repeatable sum-check method, progressively extending same-level practice, or repeating after interruption. At least four answers and at least 80% correct triggers a descriptive accuracy strength; a level with at least three answers and below 75% accuracy triggers untimed review advice. Other strengths are grounded in the within-level trend.

## Limitations and appropriate use

- The report is about this gameplay session, not a measurement of how many seconds someone can pay attention or a measure of general intelligence.
- Timing also depends on familiarity with Fibonacci sequences, reading speed, motor speed, mathematical difficulty, assistive technology and interruptions. Even questions within a difficulty level vary.
- The timed game advances difficulty, so early and late phases at different difficulties are not treated as comparable. Three lives and three minutes limit the amount of evidence; short sessions may have insufficient data.
- Rules and thresholds are engineering defaults, not empirically validated norms or percentiles. Do not use the report to diagnose, rank candidates or make hiring/admission decisions. A formal aptitude instrument would require validated task designs, adequate comparable trials, consent, reference data and reliability/validity evaluation.
- Session data is stored only in memory until the player exports it. Exported JSON includes raw game responses and timing; obtain appropriate consent before collecting or sharing it. Raw data is not sent to a server.

## Files changed by this update

- `src/App.jsx` — notice and integration with existing hooks
- `src/App.css` — report styling
- `src/hooks/useSessionTracker.js` — React hook and browser listeners
- `src/services/sessionTracker.js` — session timing recorder
- `src/services/sessionAnalytics.js` — preserves baseline metrics and includes assessment
- `src/services/performanceAssessment.js` — statistical rules and feedback
- `src/components/AssessmentReport.jsx` — report display
- `src/components/Results.jsx` — report integration, per-question metrics and JSON export
- `tests/assessment.test.js` — built-in Node test suite
- `package.json` — adds the test script; no new project dependencies
- `ASSESSMENT.md` — this guide

## Apply the update to the GitHub repository

If the original game has already been cloned, work in that existing clone. Do not delete or replace its hidden `.git` directory. Review local changes with `git status` first; commit or stash unrelated work before pulling. With a clean working tree:

```bash
git switch main
git pull origin main
git switch -c aptitude-assessment
```

Extract the updated ZIP separately. Copy the files listed above into the corresponding locations in your existing clone (including the new files and tests folder). This preserves Git history and remote configuration. If those files have changed since the supplied ZIP was made, reconcile differences instead of overwriting.

In the clone, run `npm ci`, `npm test`, `npm run lint`, `npm run dev` and check the game. Then:

```bash
git status
git add src/App.jsx src/App.css src/hooks/useSessionTracker.js src/services/sessionTracker.js src/services/sessionAnalytics.js src/services/performanceAssessment.js src/components/AssessmentReport.jsx src/components/Results.jsx tests/assessment.test.js package.json ASSESSMENT.md
git diff --cached
git commit -m "Add session-based task performance assessment"
git push -u origin aptitude-assessment
```

Open https://github.com/farhaanah15/leap_fibonacci and create a pull request to main. You need write permission; otherwise, fork the project and open a pull request from your fork. Do not commit exported player session JSON, credentials or node_modules.
