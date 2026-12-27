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
    (word) => word.length >= TEMPLATES.lyrics.blankMinLetters && !STOP_WORDS.has(word),
  );

  return [...new Set(words)];
}

function blankToken(token: string, word: string): string {
  const letterCore = /[\p{L}\p{N}](.*[\p{L}\p{N}])?/u;

  return normalizeForCompare(token) === word ? token.replace(letterCore, BLANK) : token;
}

// Every occurrence goes, punctuation around it stays: "love," → "___,".
export function blankLines(lines: string[], word: string): string {
  const blanked = lines.map((line) =>
    line
      .split(' ')
      .map((token) => blankToken(token, word))
      .join(' '),
  );

  return showLines(blanked);
}

export function countWord(lines: string[], word: string): number {
  return chorusWords(lines).filter((item) => item === word).length;
}
