import { CARD_FORMAT, CARD_ORIGIN } from '@beatswipe/shared';
import type { QuizCard, Reveal } from '@beatswipe/shared';

import type { CardAnswer, Finding, RenderContext, StoredCard } from '../../types/templates.types';
import { fingerprintOf } from '../fingerprint';
import { cardSlots } from './cardSlots';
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
    guess: null,
  };
  const reveal: StoredCard['reveal'] = {
    ...revealAnswer(answer),
    explanation: fillSlots(wording.explanation, slots),
    didYouKnow: null,
    song: null,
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

export function renderCards(
  items: { finding: Finding; id: string }[],
  ctx: RenderContext,
): StoredCard[] {
  return items.map(({ finding, id }) => renderCard(finding, id, ctx));
}
