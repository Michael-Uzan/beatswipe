import type { Clue } from '../../types/arrange.types';
import { CARD_FORMAT } from '@beatswipe/shared';

import { normalizeForCompare } from '../../utils/text.utils';
import { phrase } from './arrange.utils';
import { ARRANGE_WORDING } from './arrange.wording.consts';
import type { ClueInput } from './clue.utils';
import { buildClue, correctLabelsOf, idsWhere, optionsOf, payoffTracks } from './clue.utils';

function wordsOf(text: string): string[] {
  return normalizeForCompare(text).split(' ');
}

export function blankTitleClue(input: ClueInput): Clue | null {
  const { payoff, rng } = input;
  const [word] = correctLabelsOf(payoff);
  const song = payoffTracks(input).find((track) => word && wordsOf(track.title).includes(word));
  if (!song || !word) {
    return null;
  }
  const rulesOut = idsWhere(optionsOf(payoff), (label) => !wordsOf(song.title).includes(label));

  return buildClue(
    payoff,
    phrase(ARRANGE_WORDING.clueBlankTitle, { label: song.label }, rng),
    rulesOut,
  );
}

export function blankLetterClue(input: ClueInput): Clue | null {
  const { payoff, rng } = input;
  const [word] = correctLabelsOf(payoff);
  const [song] = payoffTracks(input);
  if (!song || !word) {
    return null;
  }
  const letter = normalizeForCompare(word).charAt(0);
  const rulesOut = idsWhere(
    optionsOf(payoff),
    (label) => !normalizeForCompare(label).startsWith(letter),
  );
  const slots = { label: song.label, letter: letter.toUpperCase() };

  return buildClue(payoff, phrase(ARRANGE_WORDING.clueBlankLetter, slots, rng), rulesOut);
}

export function keyClue(input: ClueInput): Clue | null {
  const { payoff, rng } = input;
  const [song] = payoffTracks(input);
  if (!song?.key) {
    return null;
  }
  const { mode } = song.key;
  const rulesOut = idsWhere(optionsOf(payoff), (label) => !label.endsWith(` ${mode}`));

  return buildClue(
    payoff,
    phrase(ARRANGE_WORDING.clueKey, { label: song.label, mode }, rng),
    rulesOut,
  );
}

export function siblingClue(input: ClueInput): Clue | null {
  const { payoff, rng } = input;
  const song = payoffTracks(input).find((track) =>
    input.tracks.some(
      (other) => other.number !== track.number && track.album !== '' && other.album === track.album,
    ),
  );
  if (!song || payoff.answer.format !== CARD_FORMAT.swipe) {
    return null;
  }

  return buildClue(payoff, phrase(ARRANGE_WORDING.clueSibling, { label: song.label }, rng), []);
}
