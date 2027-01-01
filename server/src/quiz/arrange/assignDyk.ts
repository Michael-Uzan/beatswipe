import { REVEAL_NOTE } from '@beatswipe/shared';
import type { RevealNote, Topic } from '@beatswipe/shared';

import { PLACES } from '../../config/places.config';
import { DISTANCE_KIND, DYK_TIER } from '../../consts/arrange.consts';
import type { ArrangeItem, DykCandidate } from '../../types/arrange.types';
import type { DidYouKnow, Rng } from '../../types/templates.types';
import { spoilsOthers } from './spoilers';
import { teaserFor } from './teasers';

export type Slot = DykCandidate | null;

function topicOf(item: ArrangeItem): Topic | null {
  return item.stored.card.topics[0] ?? null;
}

interface Shown {
  facts: Set<string>;
  kinds: Set<string>;
  places: Set<string>;
  distances: number;
}

function isDistance({ kindKey }: DykCandidate): boolean {
  return Object.values<string>(DISTANCE_KIND).includes(kindKey ?? '');
}

function isShown(option: DykCandidate, shown: Shown): boolean {
  const kindUsed = option.kindKey !== undefined && shown.kinds.has(option.kindKey);

  const placeUsed = (option.placeIds ?? []).some((id) => shown.places.has(id));

  const full = isDistance(option) && shown.distances >= PLACES.maxDistanceFacts;

  return full || kindUsed || placeUsed || shown.facts.has(option.seenKey);
}

function markShown(option: DykCandidate, shown: Shown): void {
  shown.facts.add(option.seenKey);
  option.placeIds?.forEach((id) => shown.places.add(id));
  shown.distances += isDistance(option) ? 1 : 0;
  if (option.kindKey !== undefined) {
    shown.kinds.add(option.kindKey);
  }
}

// First candidate this quiz hasn't shown that spoils no card, its own included.
function firstFit(options: DykCandidate[], items: ArrangeItem[], shown: Shown): Slot {
  const fit = options.find(
    (option) => !isShown(option, shown) && !spoilsOthers(option.touches, items, []),
  );

  return fit ?? null;
}

// Cards left empty tease the topic of a later card, once per topic.
function addTeasers(items: ArrangeItem[], slots: Slot[], rng: Rng): Slot[] {
  const teased = new Set<Topic>();

  return slots.map((slot, index) => {
    if (slot) {
      return slot;
    }
    const later = items
      .slice(index + 1)
      .map(topicOf)
      .find((topic) => topic !== null && !teased.has(topic));
    if (!later) {
      return null;
    }
    teased.add(later);

    return teaserFor(later, rng);
  });
}

function noteOf({ tier }: DykCandidate): RevealNote {
  if (tier === DYK_TIER.clue) {
    return REVEAL_NOTE.hint;
  }

  return tier === DYK_TIER.teaser ? REVEAL_NOTE.teaser : REVEAL_NOTE.fact;
}

export function toDidYouKnow(slot: Slot): DidYouKnow | null {
  return slot ? { text: slot.text, sourceUrl: slot.sourceUrl, kind: noteOf(slot) } : null;
}

// Cards are in final order. `planted` is the clue, forced onto its host slot.
export function assignSlots(
  items: ArrangeItem[],
  candidates: DykCandidate[][],
  planted: { index: number; clue: DykCandidate } | null,
  rng: Rng,
): Slot[] {
  const shown: Shown = { facts: new Set(), kinds: new Set(), places: new Set(), distances: 0 };
  if (planted) {
    markShown(planted.clue, shown);
  }
  const slots = items.map((_, index): Slot => {
    if (planted?.index === index) {
      return planted.clue;
    }
    const fit = firstFit(candidates[index] ?? [], items, shown);
    if (fit) {
      markShown(fit, shown);
    }

    return fit;
  });

  return addTeasers(items, slots, rng);
}
