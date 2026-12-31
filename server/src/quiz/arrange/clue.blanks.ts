import type { Clue } from '../../types/arrange.types';
import { ALPHABET_HALF_END } from '../../consts/arrange.consts';
import { normalizeForCompare } from '../../utils/text.utils';
import { phrase } from './arrange.utils';
import { ARRANGE_WORDING } from './arrange.wording.consts';
import type { ClueInput } from './clue.utils';
import { buildClue, correctLabelsOf, idsWhere, optionsOf, payoffTracks } from './clue.utils';

function inFirstHalf(word: string): boolean {
  return normalizeForCompare(word).charAt(0) <= ALPHABET_HALF_END;
}

// Used when the exact letter would single out the answer: half the alphabet leaves company.
export function blankHalfAlphabetClue(input: ClueInput): Clue | null {
  const { payoff, rng } = input;
  const [word] = correctLabelsOf(payoff);
  const [song] = payoffTracks(input);
  // "A to M" or "N to Z" says nothing true about a word in another script.
  if (!song || !word || !/^[a-z]/.test(normalizeForCompare(word))) {
    return null;
  }
  const first = inFirstHalf(word);
  const rulesOut = idsWhere(optionsOf(payoff), (label) => inFirstHalf(label) !== first);
  const wording = first ? ARRANGE_WORDING.clueBlankFirstHalf : ARRANGE_WORDING.clueBlankSecondHalf;

  return buildClue(payoff, phrase(wording, { label: song.label }, rng), rulesOut);
}
