import { CARD_FORMAT } from '@beatswipe/shared';

import type { Clue } from '../../types/arrange.types';
import { phrase } from './arrange.utils';
import { ARRANGE_WORDING } from './arrange.wording.consts';
import type { ClueInput } from './clue.utils';
import { buildClue, correctLabelsOf, optionsOf, payoffTracks } from './clue.utils';

// Names no song: only the mode the correct pair lives in.
export function sharedKeyClue(input: ClueInput): Clue | null {
  const { payoff, rng } = input;
  if (payoff.answer.format !== CARD_FORMAT.multi) {
    return null;
  }
  const tracks = payoffTracks(input);
  const correct = correctLabelsOf(payoff);
  const mode = tracks.find((track) => correct.includes(track.label))?.key?.mode;
  if (!mode) {
    return null;
  }
  const otherMode = new Set(
    tracks.filter((track) => track.key && track.key.mode !== mode).map((track) => track.label),
  );
  const rulesOut = optionsOf(payoff)
    .filter((option) => otherMode.has(option.label))
    .map((option) => option.id);

  return buildClue(payoff, phrase(ARRANGE_WORDING.clueSharedKey, { mode }, rng), rulesOut);
}
