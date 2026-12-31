import { FACT_SPOILERS } from '../../consts/didYouKnow.consts';
import type { DykCandidate, DykTier } from '../../types/arrange.types';
import type { CardFact, FactKey, Rng } from '../../types/templates.types';
import { sameFact } from '../../templates/factsOf';
import { fillSlots } from '../../templates/render/fillSlots';

export function phrase(
  phrasings: readonly string[],
  slots: Record<string, string>,
  rng: Rng,
): string {
  return fillSlots(rng.pick(phrasings), slots);
}

interface CandidateExtra {
  sourceUrl?: string | null | undefined;
  seenKey?: string;
  kindKey?: string | undefined;
  placeIds?: string[];
}

export function makeCandidate(
  tier: DykTier,
  text: string,
  touches: CardFact[],
  extra: CandidateExtra = {},
): DykCandidate {
  const { sourceUrl = null, seenKey = text, kindKey, placeIds } = extra;
  const candidate = { text, sourceUrl, tier, touches, seenKey, kindKey };

  return placeIds ? { ...candidate, placeIds } : candidate;
}

export function uniqueFacts(facts: CardFact[]): CardFact[] {
  return facts.filter((fact, index) => facts.findIndex((other) => sameFact(fact, other)) === index);
}

export function factsOnTracks(trackNumbers: number[], keys: FactKey[]): CardFact[] {
  return trackNumbers.flatMap((trackNumber) => keys.map((key): CardFact => ({ trackNumber, key })));
}

// Spoiler patterns the text matches, crossed with the card's tracks.
export function spoilerTouches(text: string, trackNumbers: number[]): CardFact[] {
  const keys = Object.entries(FACT_SPOILERS)
    .filter(([, pattern]) => pattern.test(text))
    .map(([key]) => key as FactKey);

  return factsOnTracks(trackNumbers, keys);
}
