import { useState, useEffect, useCallback } from "react";
import { createSessionTracker } from "../services/sessionTracker.js";

export default function useSessionTracker() {
  const [tracker] = useState(() => createSessionTracker());

  const startSession = useCallback(
    config => tracker.startSession(config, document.hidden),
    [tracker]
  );

  useEffect(() => {
    const activity = () => tracker.noteActivity();
    const visibility = () => tracker.noteVisibility(document.hidden);
    window.addEventListener("pointermove", activity);
    window.addEventListener("pointerdown", activity);
    window.addEventListener("keydown", activity);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("pointermove", activity);
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("keydown", activity);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [tracker]);

  return {
    startSession,
    startQuestion: tracker.startQuestion,
    recordAnswer: tracker.recordAnswer,
    endSession: tracker.endSession
  };
}
