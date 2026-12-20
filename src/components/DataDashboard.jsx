import { useState, useEffect } from "react";
import {
  getSessions,
  exportAllJSON,
  exportSessionsCSV,
  exportQuestionsCSV,
  pendingCount,
  syncPending
} from "../services/dataStore";

export default function DataDashboard({ onBack }) {
  const [server, setServer] = useState(null); // null = loading, false = offline
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState(null);
  const [pending, setPending] = useState(pendingCount());

  async function load() {
    try {
      await syncPending();
      setPending(pendingCount());
      const [r, s] = await Promise.all([
        fetch("/api/sessions").then(x => {
          if (!x.ok) throw new Error();
          return x.json();
        }),
        fetch("/api/stats").then(x => x.json())
      ]);
      setRows(r);
      setStats(s);
      setServer(true);
    } catch {
      setServer(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // ---------- offline fallback: this device only ----------
  if (server === false) {
    const local = getSessions();
    return (
      <section className="results-screen">
        <h1>Collected Data</h1>
        <p className="sync-note">
          Server not reachable. Showing data saved on this device only
          ({local.length} sessions). It will upload automatically when the server is back.
        </p>
        <button className="secondary-button" onClick={exportSessionsCSV} disabled={!local.length}>Export Sessions CSV</button>
        <button className="secondary-button" onClick={exportQuestionsCSV} disabled={!local.length}>Export Questions CSV</button>
        <button className="secondary-button" onClick={exportAllJSON} disabled={!local.length}>Export All JSON</button>
        <button className="secondary-button" onClick={load}>Retry Connection</button>
        <button className="primary-button" onClick={onBack}>Back</button>
      </section>
    );
  }

  if (server === null) {
    return (
      <section className="results-screen">
        <h1>Collected Data</h1>
        <p>Loading...</p>
      </section>
    );
  }

  return (
    <section className="results-screen">
      <h1>Collected Data</h1>

      <p>
        Players: <b>{stats.players}</b> &nbsp;|&nbsp; Sessions: <b>{stats.sessions}</b>
        &nbsp;|&nbsp; Questions: <b>{stats.questions}</b> &nbsp;|&nbsp; Accuracy:{" "}
        <b>{stats.accuracyPct ?? "—"}%</b> &nbsp;|&nbsp; Avg response:{" "}
        <b>{stats.avgResponseMs ?? "—"} ms</b> &nbsp;|&nbsp; Tab switches:{" "}
        <b>{stats.tabSwitches}</b>
      </p>

      {pending > 0 && (
        <p className="sync-note">{pending} session(s) on this device not uploaded yet.</p>
      )}

      <div style={{ overflowX: "auto" }}>
        <table className="results-table">
          <thead>
            <tr>
              <th>Player</th>
              <th>Age</th>
              <th>Gender</th>
              <th>Started</th>
              <th>Score</th>
              <th>Acc %</th>
              <th>Avg ms</th>
              <th>Inactive ms</th>
              <th>Tab sw.</th>
              <th>End</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.session_id}>
                <td>{r.participant_id}</td>
                <td>{r.age ?? "—"}</td>
                <td>{r.gender || "—"}</td>
                <td>{new Date(r.started_at).toLocaleString()}</td>
                <td>{r.score}</td>
                <td>{r.accuracy_pct ?? "—"}</td>
                <td>{r.avg_response_ms ?? "—"}</td>
                <td>{r.total_inactivity_ms}</td>
                <td>{r.tab_switches}</td>
                <td>{r.end_reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rows.length === 0 && <p>No sessions yet. Play a round first.</p>}

      <a href="/api/export/sessions.csv" download><button className="secondary-button">Export Sessions CSV</button></a>
      <a href="/api/export/questions.csv" download><button className="secondary-button">Export Questions CSV</button></a>
      <a href="/api/export/players.csv" download><button className="secondary-button">Export Players CSV</button></a>
      <a href="/api/export/database.db" download><button className="secondary-button">Download Database</button></a>
      <button className="secondary-button" onClick={load}>Refresh</button>
      <button className="primary-button" onClick={onBack}>Back</button>
    </section>
  );
}
