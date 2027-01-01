import { GUESS } from '../config/guess.config';
import {
  LATER_BRACKET_PATTERN,
  LETTER_OR_DIGIT_PATTERN,
  NON_LATIN_LETTER_PATTERN,
} from '../consts/guess.consts';
import { collapseWhitespace, unquoted } from '../utils/text.utils';

export function displayTitle(title: string): string {
  // Brackets go before the dash suffix, so "(Live - 2011)" is not cut in half.
  const withoutBrackets = title.trim().replace(LATER_BRACKET_PATTERN, '');
  const withoutSuffix = withoutBrackets.split(' - ')[0] ?? '';

  return collapseWhitespace(unquoted(withoutSuffix));
}

export function acceptedTitles(title: string): string[] {
  const titles = new Set([displayTitle(title), collapseWhitespace(unquoted(title))]);

  return [...titles];
}

export function isGuessable(title: string): boolean {
  const shown = displayTitle(title);
  const letterCount = shown.match(LETTER_OR_DIGIT_PATTERN)?.length ?? 0;

  return letterCount >= GUESS.minTitleLetters && !NON_LATIN_LETTER_PATTERN.test(shown);
}
