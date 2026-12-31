import { ARRANGE_MATHS, DYK_TIER } from '../../consts/arrange.consts';
import type { DykCandidate } from '../../types/arrange.types';
import type { Comparison } from '../../types/place.types';
import type { CardFact } from '../../types/templates.types';
import { formatNumber } from '../../utils/number.utils';
import { makeCandidate } from './arrange.utils';

export function shownKm(metres: number): string {
  const km = metres / ARRANGE_MATHS.metresPerKm;
  // A short court would read "0 km" with one decimal.
  const tiny = km < 10 ** -ARRANGE_MATHS.decimals;
  const decimals = tiny ? ARRANGE_MATHS.decimals + 1 : ARRANGE_MATHS.decimals;
  const scale = 10 ** decimals;
  const fine = Math.round(km * scale) / scale;

  return formatNumber(fine < ARRANGE_MATHS.wholeKmFrom ? fine : Math.round(km));
}

// The kind is also the seen key: a quiz shows one fact of each sort.
export function distanceCandidate(
  text: string,
  comparison: Comparison,
  kindKey: string,
  touches: CardFact[] = [],
): DykCandidate {
  const { placeIds, sourceUrl } = comparison;
  const extra = { seenKey: kindKey, kindKey, placeIds, sourceUrl };

  return makeCandidate(DYK_TIER.maths, text, touches, extra);
}
