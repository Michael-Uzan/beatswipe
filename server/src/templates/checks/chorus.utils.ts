import { TEMPLATES } from '../../config/templates.config';
import { BLANK, CHORUS_LINE_JOIN, STOP_WORDS } from '../../consts/lyrics.consts';
import { normalizeForCompare } from '../../utils/text.utils';

// "Don't" → "dont", "love," → "love": words compare without case or punctuation.
export function chorusWords(lines: string[]): string[] {
  return lines.flatMap((line) => normalizeForCompare(line).split(' ')).filter(Boolean);
}

export function showLines(lines: string[]): string {
  return lines.join(CHORUS_LINE_JOIN);
}

// Fair blanks in first-seen order: long enough and not a filler word.
export function candidateWords(lines: string[]): string[] {
  const words = chorusWords(lines).filter(
    (word) =>
      word.length >= TEMPLATES.lyrics.blankMinLetters &&
      !STOP_WORDS.has(word) &&
      !/\p{N}/u.test(word),
  );

  return [...new Set(words)];
}

// Same word boundaries as chorusWords: any non-letter splits, apostrophes stay inside ("Don't").
function blankLine(line: string, word: string): string {
  const wordRun = /[\p{L}\p{N}\p{M}]+(?:['’‘`][\p{L}\p{N}\p{M}]+)*/gu;

  return line.replace(wordRun, (found) => (normalizeForCompare(found) === word ? BLANK : found));
}

// Every occurrence goes, punctuation around it stays: "love," → "___,".
export function blankLines(lines: string[], word: string): string {
  return showLines(lines.map((line) => blankLine(line, word)));
}
