import { normalizeForCompare } from './text.utils';

function bigrams(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (let i = 0; i < text.length - 1; i++) {
    const pair = text.slice(i, i + 2);
    counts.set(pair, (counts.get(pair) ?? 0) + 1);
  }

  return counts;
}

// Sørensen–Dice on character bigrams, spaces removed: "AC/DC" and "ac dc" compare equal.
export function similarity(a: string, b: string): number {
  const left = normalizeForCompare(a).replace(/ /g, '');
  const right = normalizeForCompare(b).replace(/ /g, '');
  if (left === '' || right === '') {
    return 0;
  }
  if (left === right) {
    return 1;
  }
  const leftPairs = bigrams(left);
  const rightPairs = bigrams(right);
  let shared = 0;
  for (const [pair, count] of leftPairs) {
    shared += Math.min(count, rightPairs.get(pair) ?? 0);
  }
  const total = left.length - 1 + (right.length - 1);
  const score = total === 0 ? 0 : (2 * shared) / total;

  return Math.round(score * 1000) / 1000;
}
