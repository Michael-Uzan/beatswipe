import type {
  ArrangeContext,
  ArrangedItem,
  ArrangeItem,
  DykCandidate,
} from '../../types/arrange.types';
import type { StoredCard } from '../../types/templates.types';
import { candidateNamesHidden } from '../../guess/hideSongs';
import { assignSlots, toDidYouKnow } from './assignDyk';
import { candidatesFor } from './candidates';
import { planClue } from './pickClue';
import type { CluePlan } from './pickClue';

function candidatesOf(items: ArrangeItem[], ctx: ArrangeContext): DykCandidate[][] {
  return items.map(({ finding }, index) => {
    const otherCards = items.flatMap((other, at) =>
      at !== index && other.finding ? [other.finding.trackNumbers] : [],
    );

    const found = finding ? candidatesFor(finding, ctx, otherCards) : [];

    return found.filter((candidate) => !candidateNamesHidden(candidate, ctx.hidden));
  });
}

// Picker order stays; only the payoff moves to the last slot.
function finalOrder(count: number, plan: CluePlan | null): number[] {
  const indexes = Array.from({ length: count }, (_, index) => index);
  if (!plan) {
    return indexes;
  }

  return [...indexes.filter((index) => index !== plan.payoff), plan.payoff];
}

// Orders the quiz, plants one clue on card 3–5 and gives every card a connected,
// spoiler-free did-you-know (else a teaser, else none). Also returns what was chosen, for tests.
export function arrangeQuizDetailed(items: ArrangeItem[], ctx: ArrangeContext): ArrangedItem[] {
  const candidates = candidatesOf(items, ctx);
  const plan = planClue(items, candidates, ctx);
  const order = finalOrder(items.length, plan);
  const ordered = order.map((index) => items[index] as ArrangeItem);
  const planted = plan ? { index: order.indexOf(plan.host), clue: plan.clue } : null;
  const orderedCandidates = order.map((index) => candidates[index] ?? []);
  const slots = assignSlots(ordered, orderedCandidates, planted, ctx.rng);

  return ordered.map(({ stored, facts, finding }, index) => {
    const chosen = slots[index] ?? null;
    const didYouKnow = toDidYouKnow(chosen);

    const shown = { ...stored, reveal: { ...stored.reveal, didYouKnow } };

    return { stored: shown, facts, finding, chosen };
  });
}

export function arrangeQuiz(items: ArrangeItem[], ctx: ArrangeContext): StoredCard[] {
  return arrangeQuizDetailed(items, ctx).map(({ stored }) => stored);
}
