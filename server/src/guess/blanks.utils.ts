import { GUESS } from '../config/guess.config';
import { LETTER_OR_DIGIT_PATTERN } from '../consts/guess.consts';

function blankWord(word: string, withLetters: boolean): string {
  const length = word.match(LETTER_OR_DIGIT_PATTERN)?.length ?? 0;
  const showsLast = length > GUESS.firstLetterOnlyUpTo;
  let position = 0;

  return word.replace(LETTER_OR_DIGIT_PATTERN, (letter) => {
    const isShown = withLetters && (position === 0 || (showsLast && position === length - 1));
    position++;

    return isShown ? letter.toLowerCase() : '_';
  });
}

export function blanksOf(title: string, withLetters: boolean): string {
  const parts = title.normalize('NFC').split(/(\s+)/);

  return parts.map((part) => blankWord(part, withLetters)).join('');
}
