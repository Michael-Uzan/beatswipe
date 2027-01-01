import { CARD_FORMAT } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { DIFFICULTY } from '../../consts/templates.consts';
import type { CardMix, Finding } from '../../types/templates.types';
import { factsOf, sameFact } from '../factsOf';

export interface RuleLevel {
  topicSpread: boolean;
  formatMix: boolean;
  trackCap: boolean;
  factSpread: boolean;
}

// When 10 cards can't be found, rules give way one at a time, in this order.
export const RELAX_LEVELS = [
  { topicSpread: true, formatMix: true, trackCap: true, factSpread: true },
  { topicSpread: false, formatMix: true, trackCap: true, factSpread: true },
  { topicSpread: false, formatMix: false, trackCap: true, factSpread: true },
  { topicSpread: false, formatMix: false, trackCap: false, factSpread: true },
  { topicSpread: false, formatMix: false, trackCap: false, factSpread: false },
] as const satisfies readonly RuleLevel[];

export function isNear(finding: Finding): boolean {
  return finding.difficulty === DIFFICULTY.near;
}

function countWhere(picked: readonly Finding[], test: (finding: Finding) => boolean): number {
  return picked.filter(test).length;
}

function familyOf(finding: Finding): string {
  return TEMPLATES.checkFamilies[finding.checkId] ?? finding.checkId;
}

function givesAway(card: Finding, other: Finding): boolean {
  const facts = factsOf(other);

  return (card.extraFacts ?? []).some((extra) => facts.some((fact) => sameFact(extra, fact)));
}

// Never relaxed: one card per check family, at most 3 anchor cards, each anchor once,
// and no reveal that names another card's answer.
function keepsHardRules(picked: readonly Finding[], finding: Finding): boolean {
  if (picked.some((other) => familyOf(other) === familyOf(finding))) {
    return false;
  }
  if (picked.some((other) => givesAway(other, finding) || givesAway(finding, other))) {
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
function keepsFormatMix(picked: readonly Finding[], finding: Finding, mix: CardMix): boolean {
  const { answer } = finding;
  const sameFormat = countWhere(picked, (other) => other.answer.format === answer.format);
  if (sameFormat >= mix.formats[answer.format]) {
    return false;
  }
  if (isNear(finding) && countWhere(picked, isNear) >= TEMPLATES.nearMissCards.max) {
    return false;
  }
  if (answer.format !== CARD_FORMAT.swipe) {
    return true;
  }
  const maxPerSide = Math.ceil(mix.formats.swipe / 2);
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

// One card per song fact: a finding may not touch a fact a picked card already shows.
export function keepsFactSpread(picked: readonly Finding[], finding: Finding): boolean {
  const facts = factsOf(finding);
  const overlaps = picked.some((other) =>
    factsOf(other).some((shown) => facts.some((fact) => sameFact(fact, shown))),
  );

  return !overlaps;
}

export function fitsRules(
  picked: readonly Finding[],
  finding: Finding,
  level: RuleLevel,
  mix: CardMix,
): boolean {
  if (picked.length >= mix.cards || !keepsHardRules(picked, finding)) {
    return false;
  }
  if (level.formatMix && !keepsFormatMix(picked, finding, mix)) {
    return false;
  }
  if (level.topicSpread && !keepsTopicSpread(picked, finding)) {
    return false;
  }
  if (level.factSpread && !keepsFactSpread(picked, finding)) {
    return false;
  }
  const fits = !level.trackCap || keepsTrackCap(picked, finding);

  return fits;
}
