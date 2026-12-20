const KEY = "fibdetect.sessions";

export function getSessions() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
}

export function saveSession(session, analytics) {
  const all = getSessions();
  if (all.some(s => s.session.sessionId === session.sessionId)) return;
  all.push({ session, analytics, synced: false });
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch (e) {
    console.error("Could not save session", e);
  }
  syncPending();
}

function writeAll(all) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch (e) {
    console.error("Could not update local data", e);
  }
}

export function pendingCount() {
  return getSessions().filter(s => s.synced === false).length;
}

let syncing = false;

// sends every session that is not on the server yet; safe to call anytime
export async function syncPending() {
  if (syncing) return;
  syncing = true;
  try {
    for (const item of getSessions().filter(s => s.synced === false)) {
      const player = item.session.config?.player || {
        participantId: item.session.config?.participantId || "unknown"
      };
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          player,
          session: item.session,
          analytics: item.analytics
        })
      });
      if (!res.ok) break;
      const all = getSessions();
      const found = all.find(s => s.session.sessionId === item.session.sessionId);
      if (found) found.synced = true;
      writeAll(all);
    }
  } catch {
    // server not reachable: data stays on this device and is retried later
  } finally {
    syncing = false;
  }
}

export function clearSessions() {
  localStorage.removeItem(KEY);
}

function download(text, filename, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(v) {
  if (v === null || v === undefined) return "";
  const s = Array.isArray(v) ? v.join(" ") : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCSV(rows) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  return [cols.join(","), ...rows.map(r => cols.map(c => csvCell(r[c])).join(","))].join("\n");
}

export function exportAllJSON() {
  download(JSON.stringify(getSessions(), null, 2), "fibdetect_all_sessions.json", "application/json");
}

// one row per session
export function exportSessionsCSV() {
  const rows = getSessions().map(({ session: s, analytics: a }) => ({
    sessionId: s.sessionId,
    participantId: s.config?.participantId || "",
    startedAt: s.startedAt,
    endedAt: s.endedAt,
    durationMs: s.durationMs,
    endReason: s.endReason,
    livesRemaining: s.livesRemaining,
    score: a.score,
    totalQuestions: a.totalQuestions,
    correct: a.correctAnswers,
    incorrect: a.incorrectAnswers,
    accuracyPct: a.accuracy,
    avgResponseMs: a.averageResponseTimeMs,
    fastestMs: a.fastestResponseMs,
    slowestMs: a.slowestResponseMs,
    responseStdDevMs: a.responseTimeStdDevMs,
    maxConsecutiveErrors: a.maxConsecutiveErrors,
    totalInactivityMs: a.totalInactivityMs,
    inactivityEvents: s.inactivityEvents.length,
    tabSwitches: a.tabSwitchCount,
    easyAccuracyPct: a.byDifficulty.easy.accuracy,
    mediumAccuracyPct: a.byDifficulty.medium.accuracy,
    hardAccuracyPct: a.byDifficulty.hard.accuracy,
    easyAvgMs: a.byDifficulty.easy.averageResponseTimeMs,
    mediumAvgMs: a.byDifficulty.medium.averageResponseTimeMs,
    hardAvgMs: a.byDifficulty.hard.averageResponseTimeMs
  }));
  download(toCSV(rows), "fibdetect_sessions.csv", "text/csv");
}

// one row per question answered (all sessions)
export function exportQuestionsCSV() {
  const rows = [];
  getSessions().forEach(({ session: s }) => {
    s.questions.forEach(q => {
      rows.push({
        sessionId: s.sessionId,
        participantId: s.config?.participantId || "",
        questionNumber: q.questionNumber,
        difficulty: q.difficulty,
        displayedSequence: q.displayedSequence,
        incorrectIndex: q.incorrectIndex,
        selectedIndex: q.selectedIndex,
        incorrectValue: q.incorrectValue,
        correctValue: q.correctValue,
        selectedValue: q.selectedValue,
        isCorrect: q.isCorrect,
        pointsAwarded: q.pointsAwarded,
        errorMagnitude: q.errorMagnitude,
        errorRatio: q.errorRatio,
        responseTimeMs: q.responseTimeMs,
        inactivityMs: q.inactivityMs,
        tabSwitchCount: q.tabSwitchCount,
        livesBefore: q.livesBeforeAnswer,
        livesAfter: q.livesAfterAnswer,
        presentedAt: q.questionPresentedAt,
        answeredAt: q.answeredAt
      });
    });
  });
  download(toCSV(rows), "fibdetect_questions.csv", "text/csv");
}
