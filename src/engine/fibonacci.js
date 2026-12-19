export function generateFibonacci(length) {
  if (length <= 0) return [];
  if (length === 1) return [0];

  const sequence = [0, 1];

  for (let i = 2; i < length; i++) {
    sequence.push(sequence[i - 1] + sequence[i - 2]);
  }

  return sequence;
}

export function getFibonacciSegment(start, length) {
  return generateFibonacci(start + length)
    .slice(start, start + length);
}