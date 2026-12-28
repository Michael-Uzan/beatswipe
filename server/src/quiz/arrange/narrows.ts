import { CARD_FORMAT } from '@beatswipe/shared';

import type { Clue } from '../../types/arrange.types';
import type { Finding } from '../../types/templates.types';

const MIN_STANDING = 2;

export function correctIdsOf(payoff: Finding): string[] {
  const { answer } = payoff;
  if (answer.format === CARD_FORMAT.single) {
    return [answer.correctId];
  }

  return answer.format === CARD_FORMAT.multi ? answer.correctIds : [];
}

// Swipe clues never rule options out; the generators only emit relations that don't decide the card.
export function narrows(clue: Clue, payoff: Finding): boolean {
  const { answer } = payoff;
  if (answer.format === CARD_FORMAT.swipe) {
    return true;
  }
  const ruledOut = new Set(clue.rulesOut);
  const hitsCorrect = correctIdsOf(payoff).some((id) => ruledOut.has(id));
  const standing = answer.options.filter((option) => !ruledOut.has(option.id));

  return ruledOut.size > 0 && !hitsCorrect && standing.length >= MIN_STANDING;
}
