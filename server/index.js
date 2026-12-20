import express from "express";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

const db = new DatabaseSync(path.join(__dirname, "data.db"));
db.exec("PRAGMA journal_mode = WAL");

// node:sqlite rejects undefined, so turn every undefined into null
const clean = obj =>
  Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v === undefined ? null : v]));

db.exec(`
CREATE TABLE IF NOT EXISTS players (
  participant_id TEXT PRIMARY KEY,
  age INTEGER,
  gender TEXT,
  education TEXT,
  device TEXT,
  consent INTEGER,
  first_seen TEXT,
  last_seen TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  session_id TEXT PRIMARY KEY,
  participant_id TEXT,
  started_at TEXT, ended_at TEXT, duration_ms INTEGER,
  end_reason TEXT, lives_remaining INTEGER,
  score INTEGER, total_questions INTEGER, correct INTEGER, incorrect INTEGER,
  accuracy_pct REAL, avg_response_ms INTEGER, fastest_ms INTEGER, slowest_ms INTEGER,
  response_stddev_ms INTEGER, max_consecutive_errors INTEGER,
  total_inactivity_ms INTEGER, inactivity_events INTEGER, tab_switches INTEGER,
  easy_accuracy_pct REAL, medium_accuracy_pct REAL, hard_accuracy_pct REAL,
  easy_avg_ms INTEGER, medium_avg_ms INTEGER, hard_avg_ms INTEGER,
  hidden_ms INTEGER, visible_duration_ms INTEGER, median_response_ms INTEGER,
  assessment_heading TEXT, assessment_json TEXT,
  raw_json TEXT,
  received_at TEXT
);
CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT, participant_id TEXT,
  question_number INTEGER, difficulty TEXT, displayed_sequence TEXT,
  incorrect_index INTEGER, selected_index INTEGER,
  incorrect_value REAL, correct_value REAL, selected_value REAL,
  is_correct INTEGER, points_awarded INTEGER,
  error_magnitude REAL, error_ratio REAL,
  response_time_ms INTEGER, inactivity_ms INTEGER, tab_switch_count INTEGER,
  lives_before INTEGER, lives_after INTEGER,
  presented_at TEXT, answered_at TEXT,
  hidden_ms INTEGER, visible_response_ms INTEGER
);
CREATE INDEX IF NOT EXISTS idx_q_session ON questions(session_id);
`);

// older data.db files: add any columns that are missing
function addColumn(table, column, type) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name);
  if (!cols.includes(column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
}
addColumn("sessions", "hidden_ms", "INTEGER");
addColumn("sessions", "visible_duration_ms", "INTEGER");
addColumn("sessions", "median_response_ms", "INTEGER");
addColumn("sessions", "assessment_heading", "TEXT");
addColumn("sessions", "assessment_json", "TEXT");
addColumn("questions", "hidden_ms", "INTEGER");
addColumn("questions", "visible_response_ms", "INTEGER");

const upsertPlayer = db.prepare(`
INSERT INTO players (participant_id, age, gender, education, device, consent, first_seen, last_seen)
VALUES (@participantId, @age, @gender, @education, @device, @consent, @now, @now)
ON CONFLICT(participant_id) DO UPDATE SET
  age=excluded.age, gender=excluded.gender, education=excluded.education,
  device=excluded.device, consent=excluded.consent, last_seen=excluded.last_seen
`);

const insertSession = db.prepare(`
INSERT OR IGNORE INTO sessions (
  session_id,participant_id,started_at,ended_at,duration_ms,end_reason,lives_remaining,
  score,total_questions,correct,incorrect,accuracy_pct,avg_response_ms,fastest_ms,slowest_ms,
  response_stddev_ms,max_consecutive_errors,total_inactivity_ms,inactivity_events,tab_switches,
  easy_accuracy_pct,medium_accuracy_pct,hard_accuracy_pct,easy_avg_ms,medium_avg_ms,hard_avg_ms,
  hidden_ms,visible_duration_ms,median_response_ms,assessment_heading,assessment_json,
  raw_json,received_at
) VALUES (
  @session_id,@participant_id,@started_at,@ended_at,@duration_ms,@end_reason,@lives_remaining,
  @score,@total_questions,@correct,@incorrect,@accuracy_pct,@avg_response_ms,@fastest_ms,@slowest_ms,
  @response_stddev_ms,@max_consecutive_errors,@total_inactivity_ms,@inactivity_events,@tab_switches,
  @easy_accuracy_pct,@medium_accuracy_pct,@hard_accuracy_pct,@easy_avg_ms,@medium_avg_ms,@hard_avg_ms,
  @hidden_ms,@visible_duration_ms,@median_response_ms,@assessment_heading,@assessment_json,
  @raw_json,@received_at)
`);

const insertQuestion = db.prepare(`
INSERT INTO questions (session_id,participant_id,question_number,difficulty,displayed_sequence,
  incorrect_index,selected_index,incorrect_value,correct_value,selected_value,is_correct,points_awarded,
  error_magnitude,error_ratio,response_time_ms,inactivity_ms,tab_switch_count,lives_before,lives_after,
  presented_at,answered_at,hidden_ms,visible_response_ms)
VALUES (@session_id,@participant_id,@question_number,@difficulty,@displayed_sequence,
  @incorrect_index,@selected_index,@incorrect_value,@correct_value,@selected_value,@is_correct,@points_awarded,
  @error_magnitude,@error_ratio,@response_time_ms,@inactivity_ms,@tab_switch_count,@lives_before,@lives_after,
  @presented_at,@answered_at,@hidden_ms,@visible_response_ms)
`);

function saveAllInner({ player, session, analytics }) {
  const now = new Date().toISOString();
  const pid = player.participantId;
  upsertPlayer.run(clean({
    participantId: pid,
    age: player.age ?? null,
    gender: player.gender ?? null,
    education: player.education ?? null,
    device: player.device ?? null,
    consent: player.consent ? 1 : 0,
    now
  }));

  const a = analytics, d = a.byDifficulty || {};
  const res = insertSession.run(clean({
    session_id: session.sessionId,
    participant_id: pid,
    started_at: session.startedAt,
    ended_at: session.endedAt,
    duration_ms: session.durationMs,
    end_reason: session.endReason,
    lives_remaining: session.livesRemaining,
    score: a.score,
    total_questions: a.totalQuestions,
    correct: a.correctAnswers,
    incorrect: a.incorrectAnswers,
    accuracy_pct: a.accuracy,
    avg_response_ms: a.averageResponseTimeMs,
    fastest_ms: a.fastestResponseMs,
    slowest_ms: a.slowestResponseMs,
    response_stddev_ms: a.responseTimeStdDevMs,
    max_consecutive_errors: a.maxConsecutiveErrors,
    total_inactivity_ms: a.totalInactivityMs,
    inactivity_events: (session.inactivityEvents || []).length,
    tab_switches: a.tabSwitchCount,
    easy_accuracy_pct: d.easy?.accuracy ?? null,
    medium_accuracy_pct: d.medium?.accuracy ?? null,
    hard_accuracy_pct: d.hard?.accuracy ?? null,
    easy_avg_ms: d.easy?.averageResponseTimeMs ?? null,
    medium_avg_ms: d.medium?.averageResponseTimeMs ?? null,
    hard_avg_ms: d.hard?.averageResponseTimeMs ?? null,
    hidden_ms: session.hiddenMs ?? null,
    visible_duration_ms: session.visibleDurationMs ?? null,
    median_response_ms: a.medianResponseTimeMs ?? null,
    assessment_heading: a.assessment?.heading ?? null,
    assessment_json: a.assessment ? JSON.stringify(a.assessment) : null,
    raw_json: JSON.stringify(session),
    received_at: now
  }));

  if (res.changes === 0) return false; // duplicate session, already stored

  for (const q of session.questions || []) {
    insertQuestion.run(clean({
      session_id: session.sessionId,
      participant_id: pid,
      question_number: q.questionNumber,
      difficulty: q.difficulty,
      displayed_sequence: (q.displayedSequence || []).join(" "),
      incorrect_index: q.incorrectIndex,
      selected_index: q.selectedIndex,
      incorrect_value: q.incorrectValue ?? null,
      correct_value: q.correctValue ?? null,
      selected_value: q.selectedValue ?? null,
      is_correct: q.isCorrect ? 1 : 0,
      points_awarded: q.pointsAwarded,
      error_magnitude: q.errorMagnitude ?? null,
      error_ratio: q.errorRatio ?? null,
      response_time_ms: q.responseTimeMs,
      inactivity_ms: q.inactivityMs,
      tab_switch_count: q.tabSwitchCount,
      lives_before: q.livesBeforeAnswer ?? null,
      lives_after: q.livesAfterAnswer ?? null,
      presented_at: q.questionPresentedAt,
      answered_at: q.answeredAt,
      hidden_ms: q.hiddenMs ?? null,
      visible_response_ms: q.visibleResponseTimeMs ?? null
    }));
  }
  return true;
}

function saveAll(data) {
  db.exec("BEGIN");
  try {
    const r = saveAllInner(data);
    db.exec("COMMIT");
    return r;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

function csvCell(v) {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function toCSV(rows) {
  if (!rows.length) return "no data yet\n";
  const cols = Object.keys(rows[0]);
  return [cols.join(","), ...rows.map(r => cols.map(c => csvCell(r[c])).join(","))].join("\n") + "\n";
}

const app = express();
app.use(express.json({ limit: "5mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.post("/api/sessions", (req, res) => {
  const { player, session, analytics } = req.body || {};
  if (!player?.participantId || !session?.sessionId || !analytics) {
    return res.status(400).json({ error: "player.participantId, session and analytics are required" });
  }
  try {
    const stored = saveAll({ player, session, analytics });
    res.json({ ok: true, stored });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "database error" });
  }
});

app.get("/api/sessions", (_req, res) => {
  const rows = db.prepare(`
    SELECT s.session_id, s.participant_id, s.started_at, s.score, s.total_questions,
           s.accuracy_pct, s.avg_response_ms, s.total_inactivity_ms, s.tab_switches, s.end_reason,
           p.age, p.gender
    FROM sessions s LEFT JOIN players p ON p.participant_id = s.participant_id
    ORDER BY s.started_at DESC`).all();
  res.json(rows);
});

app.get("/api/stats", (_req, res) => {
  const one = sql => db.prepare(sql).get();
  res.json({
    players: one("SELECT COUNT(*) n FROM players").n,
    sessions: one("SELECT COUNT(*) n FROM sessions").n,
    questions: one("SELECT COUNT(*) n FROM questions").n,
    accuracyPct: one("SELECT ROUND(100.0*SUM(is_correct)/COUNT(*),1) v FROM questions").v,
    avgResponseMs: one("SELECT ROUND(AVG(response_time_ms)) v FROM questions").v,
    tabSwitches: one("SELECT COALESCE(SUM(tab_switches),0) v FROM sessions").v
  });
});

function sendCSV(res, name, rows) {
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
  res.send(toCSV(rows));
}

app.get("/api/export/players.csv", (_req, res) =>
  sendCSV(res, "fibdetect_players.csv", db.prepare("SELECT * FROM players").all()));

app.get("/api/export/sessions.csv", (_req, res) =>
  sendCSV(res, "fibdetect_sessions.csv", db.prepare(`
    SELECT s.session_id, s.participant_id, p.age, p.gender, p.education, p.device,
           s.started_at, s.ended_at, s.duration_ms, s.end_reason, s.lives_remaining, s.score, s.total_questions,
           s.correct, s.incorrect, s.accuracy_pct, s.avg_response_ms, s.fastest_ms, s.slowest_ms,
           s.response_stddev_ms, s.max_consecutive_errors, s.total_inactivity_ms, s.inactivity_events, s.tab_switches,
           s.hidden_ms, s.visible_duration_ms, s.median_response_ms, s.assessment_heading,
           s.easy_accuracy_pct, s.medium_accuracy_pct, s.hard_accuracy_pct, s.easy_avg_ms, s.medium_avg_ms, s.hard_avg_ms
    FROM sessions s LEFT JOIN players p ON p.participant_id = s.participant_id
    ORDER BY s.started_at`).all()));

app.get("/api/export/questions.csv", (_req, res) =>
  sendCSV(res, "fibdetect_questions.csv", db.prepare(`
    SELECT q.*, p.age, p.gender
    FROM questions q LEFT JOIN players p ON p.participant_id = q.participant_id
    ORDER BY q.session_id, q.question_number`).all()));

app.get("/api/export/database.db", (_req, res) => {
  db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
  res.download(path.join(__dirname, "data.db"), "fibdetect.db");
});

const dist = path.join(__dirname, "..", "dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`\nFibDetect running at http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const i of list || []) {
      if (i.family === "IPv4" && !i.internal) {
        console.log(`Others on the same Wi-Fi can open: http://${i.address}:${PORT}`);
      }
    }
  }
  console.log(`Database file: ${path.join(__dirname, "data.db")}\n`);
});
