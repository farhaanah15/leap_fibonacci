export const GAME_CONFIG = {
  durationSeconds: 180,
  startingLives: 3
};

export const DIFFICULTIES = {
  easy: {
    length: 6,
    minStart: 5,
    maxStart: 7,
    minErrorRatio: 0.12,
    maxErrorRatio: 0.25,
    points: 10
  },

  medium: {
    length: 7,
    minStart: 8,
    maxStart: 11,
    minErrorRatio: 0.03,
    maxErrorRatio: 0.08,
    points: 20
  },

  hard: {
    length: 8,
    minStart: 12,
    maxStart: 15,
    minErrorRatio: 0,
    maxErrorRatio: 0.015,
    points: 30
  }
};

export function getDifficulty(elapsedSeconds) {
  const stageDuration =
    GAME_CONFIG.durationSeconds / 3;

  if (elapsedSeconds < stageDuration) {
    return "easy";
  }

  if (elapsedSeconds < stageDuration * 2) {
    return "medium";
  }

  return "hard";
}