import { CARD_FORMAT, CARD_ORIGIN } from '@beatswipe/shared';
import type { QuizCard, Reveal } from '@beatswipe/shared';

import type { CardAnswer, Finding, RenderContext, StoredCard } from '../../types/templates.types';
import { fingerprintOf } from '../fingerprint';
import { cardSlots } from './cardSlots';
import { didYouKnowFor } from './didYouKnowFor';
import { fillSlots } from './fillSlots';
import { wordingFor } from './wordingFor';

type RevealAnswer = Pick<Reveal, 'correctAnswer' | 'correctOptionIds'>;

function revealAnswer(answer: CardAnswer): RevealAnswer {
  if (answer.format === CARD_FORMAT.swipe) {
    return { correctAnswer: answer.truth, correctOptionIds: null };
  }
  if (answer.format === CARD_FORMAT.single) {
    return { correctAnswer: answer.correctId, correctOptionIds: [answer.correctId] };
  }

  return { correctAnswer: answer.correctIds, correctOptionIds: answer.correctIds };
}

// Finding → what the player sees (no answer) + what is stored for grading and the reveal.
export function renderCard(finding: Finding, id: string, ctx: RenderContext): StoredCard {
  const wording = wordingFor(finding);
  const slots = cardSlots(finding, ctx.tracks);
  const { answer } = finding;
  const card: QuizCard = {
    id,
    format: answer.format,
    text: fillSlots(ctx.rng.pick(wording.prompts), slots),
    options: answer.format === CARD_FORMAT.swipe ? null : answer.options,
    trackNumbers: finding.trackNumbers,
    topics: [finding.topic],
    origin: CARD_ORIGIN.template,
    anchorWorld: finding.anchorWorld,
  };
  const reveal: StoredCard['reveal'] = {
    ...revealAnswer(answer),
    explanation: fillSlots(wording.explanation, slots),
    didYouKnow: didYouKnowFor(finding, ctx.tracks, ctx.anchors, ctx.rng, ctx.seenFacts),
  };
  const stored: StoredCard = {
    card,
    answer,
    reveal,
    fingerprint: fingerprintOf(finding),
    anchorId: finding.anchorId,
    difficulty: finding.difficulty,
  };

  return stored;
}

// A whole quiz: each card's did-you-know is kept out of the cards after it.
export function renderCards(
  items: { finding: Finding; id: string }[],
  ctx: RenderContext,
): StoredCard[] {
  const seenFacts = new Set(ctx.seenFacts);

  return items.map(({ finding, id }) => {
    const stored = renderCard(finding, id, { ...ctx, seenFacts });
    seenFacts.add(stored.reveal.didYouKnow.text);

    return stored;
  });
}
