import { CARD_FORMAT } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { DIFFICULTY } from '../../consts/templates.consts';
import type { Finding } from '../../types/templates.types';

export interface RuleLevel {
  topicSpread: boolean;
  formatMix: boolean;
  trackCap: boolean;
}

// When 10 cards can't be found, rules give way one at a time, in this order.
export const RELAX_LEVELS = [
  { topicSpread: true, formatMix: true, trackCap: true },
  { topicSpread: false, formatMix: true, trackCap: true },
  { topicSpread: false, formatMix: false, trackCap: true },
  { topicSpread: false, formatMix: false, trackCap: false },
] as const satisfies readonly RuleLevel[];

export function isNear(finding: Finding): boolean {
  return finding.difficulty === DIFFICULTY.near;
}

function countWhere(picked: readonly Finding[], test: (finding: Finding) => boolean): number {
  return picked.filter(test).length;
}

// Never relaxed: one card per check, at most 3 anchor cards, each anchor once.
function keepsHardRules(picked: readonly Finding[], finding: Finding): boolean {
  if (picked.some((other) => other.checkId === finding.checkId)) {
    return false;
  }
  if (finding.anchorId === null) {
    return true;
  }
  const anchorCards = countWhere(picked, (other) => other.anchorId !== null);
  const sameAnchor = picked.some((other) => other.anchorId === finding.anchorId);

  return anchorCards < TEMPLATES.maxAnchorCards && !sameAnchor;
}

// Card mix: format counts, swipes about half true, at most 3 near misses.
function keepsFormatMix(picked: readonly Finding[], finding: Finding): boolean {
  const { answer } = finding;
  const sameFormat = countWhere(picked, (other) => other.answer.format === answer.format);
  if (sameFormat >= TEMPLATES.formatCounts[answer.format]) {
    return false;
  }
  if (isNear(finding) && countWhere(picked, isNear) >= TEMPLATES.nearMissCards.max) {
    return false;
  }
  if (answer.format !== CARD_FORMAT.swipe) {
    return true;
  }
  const maxPerSide = Math.ceil(TEMPLATES.formatCounts.swipe / 2);
  const sameSide = countWhere(
    picked,
    (other) => other.answer.format === CARD_FORMAT.swipe && other.answer.truth === answer.truth,
  );

  return sameSide < maxPerSide;
}

function keepsTopicSpread(picked: readonly Finding[], finding: Finding): boolean {
  const sameTopic = countWhere(picked, (other) => other.topic === finding.topic);

  return sameTopic < TEMPLATES.maxCardsPerTopic;
}

function keepsTrackCap(picked: readonly Finding[], finding: Finding): boolean {
  const roomForEveryTrack = finding.trackNumbers.every(
    (track) =>
      countWhere(picked, (other) => other.trackNumbers.includes(track)) <
      TEMPLATES.maxCardsPerTrack,
  );

  return roomForEveryTrack;
}

export function fitsRules(picked: readonly Finding[], finding: Finding, level: RuleLevel): boolean {
  if (picked.length >= TEMPLATES.cardsPerQuiz || !keepsHardRules(picked, finding)) {
    return false;
  }
  if (level.formatMix && !keepsFormatMix(picked, finding)) {
    return false;
  }
  if (level.topicSpread && !keepsTopicSpread(picked, finding)) {
    return false;
  }
  const fits = !level.trackCap || keepsTrackCap(picked, finding);

  return fits;
}
