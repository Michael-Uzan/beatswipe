import { CARD_FORMAT } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import type { Finding } from '../../types/templates.types';
import { fitsRules, RELAX_LEVELS } from './pickRules';
import type { RuleLevel } from './pickRules';

const MIX_LEVELS = RELAX_LEVELS.filter((level) => level.formatMix);

export function isSeatFirst(finding: Finding): boolean {
  return TEMPLATES.seatFirstChecks.includes(finding.checkId);
}

// Whether a seat-first card could still join; true when there is none to make room for.
function leavesRoom(picked: Finding[], wanted: Finding[]): boolean {
  const fits = wanted.some((card) => MIX_LEVELS.some((level) => fitsRules(picked, card, level)));

  return wanted.length === 0 || fits;
}

function findPair(
  multis: Finding[],
  picked: Finding[],
  level: RuleLevel,
  accepts: (pair: Finding[]) => boolean,
): Finding[] | null {
  for (const first of multis) {
    if (!fitsRules(picked, first, level)) {
      continue;
    }
    const second = multis.find(
      (other) => fitsRules([...picked, first], other, level) && accepts([first, other]),
    );
    if (second) {
      return [first, second];
    }
  }

  return null;
}

// Multi cards are the rarest, so they are seated before swipes and singles take their room.
// A pair is searched for because the first multi card may clash with every other one.
export function takeMultiFirst(pools: Finding[][], picked: Finding[], wanted: Finding[]): void {
  const multis = pools.map((pool) =>
    pool.filter((finding) => finding.answer.format === CARD_FORMAT.multi),
  );
  // Fresh cards alone first, so a seen card never joins while two fresh ones fit together.
  const tiers = multis.map((_, index) => multis.slice(0, index + 1).flat());
  const roomy = (cards: Finding[]) => leavesRoom([...picked, ...cards], wanted);
  // Within a tier, a pair that leaves room wins; two multi cards still beat making room.
  const wishes = [roomy, () => true];
  for (const tier of tiers) {
    for (const accepts of wishes) {
      for (const level of MIX_LEVELS) {
        const pair = findPair(tier, picked, level, accepts);
        if (pair) {
          picked.push(...pair);

          return;
        }
      }
    }
  }
  for (const tier of tiers) {
    for (const accepts of wishes) {
      for (const level of MIX_LEVELS) {
        const single = tier.find(
          (finding) => fitsRules(picked, finding, level) && accepts([finding]),
        );
        if (single) {
          picked.push(single);

          return;
        }
      }
    }
  }
}

export function takeSeatFirst(wanted: Finding[], picked: Finding[]): void {
  for (const checkId of TEMPLATES.seatFirstChecks) {
    const cards = wanted.filter((finding) => finding.checkId === checkId);
    for (const level of MIX_LEVELS) {
      const card = cards.find((finding) => fitsRules(picked, finding, level));
      if (card) {
        picked.push(card);
        break;
      }
    }
  }
}
