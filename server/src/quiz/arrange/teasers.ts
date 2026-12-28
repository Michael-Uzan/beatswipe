import type { Topic } from '@beatswipe/shared';

import { DYK_TIER } from '../../consts/arrange.consts';
import type { DykCandidate } from '../../types/arrange.types';
import type { Rng } from '../../types/templates.types';
import { ARRANGE_WORDING } from './arrange.wording.consts';
import { makeCandidate } from './arrange.utils';

// Names a topic that comes later, never a fact; touches nothing.
export function teaserFor(topic: Topic, rng: Rng): DykCandidate {
  return makeCandidate(DYK_TIER.teaser, rng.pick(ARRANGE_WORDING.teasers[topic]), []);
}
