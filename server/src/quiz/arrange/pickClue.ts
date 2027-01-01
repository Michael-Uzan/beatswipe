import { CLUE_HOST_SLOTS, PROTECTED_TIER_MAX } from '../../consts/arrange.consts';
import { candidateNamesHidden } from '../../guess/hideSongs';
import type { ArrangeContext, ArrangeItem, Clue, DykCandidate } from '../../types/arrange.types';
import { clueFor } from './clues';
import { spoilsOthers } from './spoilers';

export interface CluePlan {
  payoff: number;
  host: number;
  clue: Clue;
}

function bestTier(options: DykCandidate[], items: ArrangeItem[]): number {
  const best = options.find((option) => !spoilsOthers(option.touches, items, []));

  return best?.tier ?? Number.POSITIVE_INFINITY;
}

// Among the host slots, the card whose best fact is weakest; never one that keeps an anchor/wiki fact.
function pickHost(
  rest: number[],
  items: ArrangeItem[],
  candidates: DykCandidate[][],
): number | null {
  const hosts = CLUE_HOST_SLOTS.map((slot) => rest[slot]).filter((index) => index !== undefined);
  const scored = hosts.map((index) => ({
    index,
    tier: bestTier(candidates[index] ?? [], items),
  }));
  const open = scored.filter(({ tier }) => tier > PROTECTED_TIER_MAX);
  const weakest = open.reduce<(typeof open)[number] | null>(
    (best, entry) => (best === null || entry.tier > best.tier ? entry : best),
    null,
  );

  return weakest?.index ?? null;
}

// First payoff (rng order) with a clue that spoils nothing but the payoff and has a host.
export function planClue(
  items: ArrangeItem[],
  candidates: DykCandidate[][],
  ctx: ArrangeContext,
): CluePlan | null {
  const order = ctx.rng.shuffle(items.map((_, index) => index));

  for (const payoff of order) {
    const finding = items[payoff]?.finding;
    const clue = finding ? clueFor(finding, ctx.tracks, ctx.rng, ctx.currentYear) : null;
    if (
      !clue ||
      candidateNamesHidden(clue, ctx.hidden) ||
      spoilsOthers(clue.touches, items, [payoff])
    ) {
      continue;
    }
    const rest = items.map((_, index) => index).filter((index) => index !== payoff);
    const host = pickHost(rest, items, candidates);
    if (host !== null) {
      return { payoff, host, clue };
    }
  }

  return null;
}
