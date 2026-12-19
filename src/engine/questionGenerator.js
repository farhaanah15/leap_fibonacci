import { getFibonacciSegment } from "./fibonacci.js";

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateQuestion() {
  const length = 6;
  const start = randomInt(4, 10);

  const originalSequence = getFibonacciSegment(start, length);
  const displayedSequence = [...originalSequence];

  const incorrectIndex = randomInt(0, length - 1);
  const correctValue = originalSequence[incorrectIndex];

  const candidates = [-3, -2, -1, 1, 2, 3]
    .map(offset => correctValue + offset)
    .filter(value =>
      value > 0 && !originalSequence.includes(value)
    );

  const incorrectValue =
    candidates[randomInt(0, candidates.length - 1)];

  displayedSequence[incorrectIndex] = incorrectValue;

  return {
    id: crypto.randomUUID(),
    originalSequence,
    displayedSequence,
    incorrectIndex,
    incorrectValue,
    correctValue
  };
}