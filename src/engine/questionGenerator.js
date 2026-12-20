import { getFibonacciSegment } from "./fibonacci.js";
import { DIFFICULTIES } from "./gameConfig.js";

// crypto.randomUUID only exists on https or localhost, so fall back on plain http (e.g. a LAN address)
function makeId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

function randomInt(min, max) {
  return Math.floor(
    Math.random() * (max - min + 1)
  ) + min;
}

export function generateQuestion(difficulty = "easy") {
  const config = DIFFICULTIES[difficulty];

  if (!config) {
    throw new Error("Invalid difficulty");
  }

  const start = randomInt(
    config.minStart,
    config.maxStart
  );

  const originalSequence = getFibonacciSegment(
    start,
    config.length
  );

  const displayedSequence = [...originalSequence];

  // Select an internal position
  const incorrectIndex = randomInt(
    1,
    config.length - 2
  );

  const correctValue =
    originalSequence[incorrectIndex];

  const minOffset = Math.max(
    1,
    Math.ceil(correctValue * config.minErrorRatio)
  );

  const maxOffset = Math.max(
    minOffset,
    Math.floor(correctValue * config.maxErrorRatio)
  );

  const previousValue =
    originalSequence[incorrectIndex - 1];

  const nextValue =
    originalSequence[incorrectIndex + 1];

  const candidates = [];

  for (
    let offset = minOffset;
    offset <= maxOffset;
    offset++
  ) {
    for (const direction of [-1, 1]) {
      const value =
        correctValue + offset * direction;

      if (
        value > previousValue &&
        value < nextValue &&
        !originalSequence.includes(value)
      ) {
        candidates.push(value);
      }
    }
  }

  if (candidates.length === 0) {
    throw new Error("No valid incorrect value");
  }

  const incorrectValue =
    candidates[randomInt(0, candidates.length - 1)];

  displayedSequence[incorrectIndex] =
    incorrectValue;

  return {
    id: makeId(),
    gameMode: "incorrect_number",
    difficulty,
    points: config.points,

    originalSequence,
    displayedSequence,

    incorrectIndex,
    incorrectValue,
    correctValue,

    errorMagnitude: Math.abs(
      incorrectValue - correctValue
    ),

    errorRatio: Math.abs(
      incorrectValue - correctValue
    ) / correctValue
  };
}