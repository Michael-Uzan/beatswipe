import { GUESS } from '../config/guess.config';
import { normalizeForCompare } from '../utils/text.utils';

function compareKey(text: string): string {
  return normalizeForCompare(text.replace(/&/g, ' and ')).replace(/ /g, '');
}

function typoLimit(length: number): number {
  if (length <= GUESS.typos.noneUpTo) {
    return 0;
  }

  return length <= GUESS.typos.oneUpTo ? 1 : GUESS.typos.max;
}

// Optimal string alignment: like Levenshtein, but swapped neighbours cost 1.
function editDistance(left: string, right: string): number {
  let twoBack: number[] = [];
  let previous = Array.from({ length: right.length + 1 }, (_, j) => j);
  for (let i = 1; i <= left.length; i++) {
    const current = [i];
    for (let j = 1; j <= right.length; j++) {
      const substitution = left[i - 1] === right[j - 1] ? 0 : 1;
      let cost = Math.min(
        (previous[j] ?? 0) + 1,
        (current[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + substitution,
      );
      const isSwap = i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1];
      if (isSwap) {
        cost = Math.min(cost, (twoBack[j - 2] ?? 0) + 1);
      }
      current.push(cost);
    }
    twoBack = previous;
    previous = current;
  }

  return previous[right.length] ?? 0;
}

// Both already without spaces, case and punctuation. A length gap alone is that many typos.
export function isNearKey(typed: string, wanted: string): boolean {
  const limit = typoLimit(wanted.length);

  return Math.abs(typed.length - wanted.length) <= limit && editDistance(typed, wanted) <= limit;
}

export function isCorrectGuess(guess: string, accepted: string[], otherTitles: string[]): boolean {
  const typed = compareKey(guess);
  if (typed === '') {
    return false;
  }
  const wanted = accepted.map(compareKey);
  if (wanted.includes(typed)) {
    return true;
  }
  if (otherTitles.map(compareKey).includes(typed)) {
    return false;
  }

  return wanted.some((key) => isNearKey(typed, key));
}
