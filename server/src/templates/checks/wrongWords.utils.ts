import { TEMPLATES } from '../../config/templates.config';
import { ENDING_PATTERNS, FORM_SUFFIXES } from '../../consts/lyrics.consts';
import type { Rng } from '../../types/templates.types';

// The word plus every stem it could be an inflection of: "changing" → "chang", "change".
function stemsOf(word: string): string[] {
  const stems = FORM_SUFFIXES.filter((suffix) => word.endsWith(suffix))
    .map((suffix) => word.slice(0, -suffix.length))
    .filter((stem) => stem.length >= TEMPLATES.lyrics.shortestStem)
    .flatMap((stem) => {
      const undoubled = stem.at(-1) === stem.at(-2) ? [stem.slice(0, -1)] : [];

      return [stem, `${stem}e`, ...undoubled];
    });
  const fromY = /ie[sd]$/.test(word) ? [`${word.slice(0, -3)}y`] : [];

  return [word, ...stems, ...fromY];
}

export function isSameWord(first: string, second: string): boolean {
  const stems = new Set(stemsOf(first));

  return stemsOf(second).some((stem) => stems.has(stem));
}

function endingOf(word: string): number {
  return ENDING_PATTERNS.findIndex((pattern) => pattern.test(word));
}

// Up to 3 wrong words that could fit the gap: the answer's ending and length first, the seed
// choosing among equals, the rest only to fill up.
export function wrongWords(answer: string, pool: string[], rng: Rng): string[] {
  const ending = endingOf(answer);
  const alike = (word: string) => endingOf(word) === ending;
  const close = (word: string) =>
    Math.abs(word.length - answer.length) <= TEMPLATES.lyrics.wrongWordLengthGap;
  const rank = (word: string) => (alike(word) ? 0 : 2) + (close(word) ? 0 : 1);
  const usable = rng.shuffle(pool.filter((word) => !isSameWord(word, answer)));
  const ranked = usable.sort((first, second) => rank(first) - rank(second));
  const chosen: string[] = [];
  for (const word of ranked) {
    const full = chosen.length >= TEMPLATES.optionsPerCard - 1;
    if (!full && !chosen.some((other) => isSameWord(other, word))) {
      chosen.push(word);
    }
  }

  return chosen;
}
