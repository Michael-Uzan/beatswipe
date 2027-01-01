import { CARD_FORMAT } from '@beatswipe/shared';

import { ANCHOR_STATUS } from '../../src/consts/anchor.consts';
import { DYK_TIER } from '../../src/consts/arrange.consts';
import type { Anchor } from '../../src/types/anchor.types';
import type { ArrangedItem } from '../../src/types/arrange.types';
import type { StoredAnswer } from '../../src/types/templates.types';
import type { DetailedQuiz } from '../../src/quiz/buildQuiz';

const TIER_NAMES = new Map<number, string>(
  Object.entries(DYK_TIER).map(([name, tier]) => [tier, name]),
);

function answerText(answer: StoredAnswer): string {
  if (answer.format === CARD_FORMAT.guess) {
    return answer.title;
  }
  if (answer.format === CARD_FORMAT.swipe) {
    return answer.truth ? 'True' : 'False';
  }
  const correctIds = answer.format === CARD_FORMAT.single ? [answer.correctId] : answer.correctIds;
  const correct = answer.options.filter((option) => correctIds.includes(option.id));

  return correct.map((option) => option.label).join(' | ');
}

function optionLines(answer: StoredAnswer): string[] {
  if (answer.format === CARD_FORMAT.swipe || answer.format === CARD_FORMAT.guess) {
    return [];
  }

  return answer.options.map((option) => `   ${option.id}) ${option.label}`);
}

function dykLine(item: ArrangedItem, payoffNumber: number): string {
  const { chosen, stored } = item;
  const text = stored.reveal.didYouKnow?.text;
  if (!chosen || !text) {
    return 'Did you know: (none)';
  }
  const tier = TIER_NAMES.get(chosen.tier) ?? String(chosen.tier);
  const label = chosen.tier === DYK_TIER.clue ? `clue → payoff #${payoffNumber}` : tier;

  return `Did you know [${label}]: ${text}`;
}

function draftTag(item: ArrangedItem, anchors: Anchor[]): string {
  const anchor = anchors.find(({ id }) => id === item.stored.anchorId);
  const isDraft = anchor !== undefined && anchor.status !== ANCHOR_STATUS.approved;

  return isDraft ? ' [draft]' : '';
}

export function formatQuiz(quiz: DetailedQuiz, anchors: Anchor[], heading: string): string {
  const partial = quiz.partial ? ' (partial)' : '';
  const lines = [`=== ${heading}${partial} ===`];
  quiz.arranged.forEach((item, index) => {
    const { text } = item.stored.card;
    lines.push('', `${index + 1}. ${text}${draftTag(item, anchors)}`);
    lines.push(...optionLines(item.stored.answer));
    lines.push(`Answer: ${answerText(item.stored.answer)}`);
    lines.push(`Explanation: ${item.stored.reveal.explanation}`);
    lines.push(dykLine(item, quiz.arranged.length));
  });

  return lines.join('\n');
}
