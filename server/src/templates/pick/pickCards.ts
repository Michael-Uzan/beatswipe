import { CARD_FORMAT } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { fingerprintOf } from '../fingerprint';
import { fitsRules, isNear, RELAX_LEVELS } from './pickRules';
import { isSeatFirst, takeMultiFirst, takeSeatFirst } from './seatFirst';
import type { Finding, PlayHistory, Rng } from '../../types/templates.types';
import type { RuleLevel } from './pickRules';

export interface PickResult {
  picked: Finding[];
  partial: boolean;
}

// Index of the newest recent quiz that showed this card or its anchor; null = fresh.
function lastSeenIn(finding: Finding, history: PlayHistory): number | null {
  const fingerprint = fingerprintOf(finding);
  const recent = history.recent.slice(0, TEMPLATES.recentQuizzesToSkip);
  const index = recent.findIndex(
    (quiz) =>
      quiz.fingerprints.includes(fingerprint) ||
      (finding.anchorId !== null && quiz.anchorIds.includes(finding.anchorId)),
  );

  return index === -1 ? null : index;
}

// Fresh cards first; seen ones after, least recently seen first.
function freshThenStale(findings: Finding[], history: PlayHistory): Finding[][] {
  const seen = findings.map((finding) => ({ finding, at: lastSeenIn(finding, history) }));
  const fresh = seen.filter((entry) => entry.at === null).map((entry) => entry.finding);
  const stale = seen
    .filter((entry) => entry.at !== null)
    .sort((first, second) => (second.at ?? 0) - (first.at ?? 0))
    .map((entry) => entry.finding);

  return [fresh, stale];
}

function take(pool: Finding[], picked: Finding[], level: RuleLevel, wanted: number): void {
  for (const finding of pool) {
    if (picked.length >= wanted) {
      return;
    }
    if (fitsRules(picked, finding, level)) {
      picked.push(finding);
    }
  }
}

// Near misses go in first so the quiz gets its 2 before obvious cards fill the formats.
function takeNearFirst(pool: Finding[], picked: Finding[], level: RuleLevel): void {
  for (const finding of pool) {
    const nearPicked = picked.filter(isNear).length;
    if (nearPicked >= TEMPLATES.nearMissCards.min) {
      return;
    }
    if (isNear(finding) && fitsRules(picked, finding, level)) {
      picked.push(finding);
    }
  }
}

// Filled in order: multi cards, the seat-first kinds, then near misses and the rest.
function fill(pools: Finding[][], wanted: Finding[]): Finding[] {
  const picked: Finding[] = [];
  takeMultiFirst(pools, picked, wanted);
  takeSeatFirst(wanted, picked);
  for (const level of RELAX_LEVELS) {
    for (const pool of pools) {
      takeNearFirst(pool, picked, level);
      take(pool, picked, level, TEMPLATES.cardsPerQuiz);
    }
  }

  return picked;
}

// Card count first, then multi cards, then how much of the 5/3/2 mix is met.
function scoreOf(picked: Finding[]): number[] {
  const met = Object.entries(TEMPLATES.formatCounts).map(([format, target]) =>
    Math.min(target, picked.filter((finding) => finding.answer.format === format).length),
  );
  const multis = picked.filter((finding) => finding.answer.format === CARD_FORMAT.multi).length;
  const mix = met.reduce((sum, count) => sum + count, 0);

  return [picked.length, Math.min(multis, TEMPLATES.formatCounts.multi), mix];
}

function isWorse(picked: Finding[], other: Finding[]): boolean {
  const theirs = scoreOf(other);

  return scoreOf(picked).some((score, index) => score < (theirs[index] ?? 0));
}

// A seat-first card never costs the quiz a card or its format mix.
function fillWithSeats(pools: Finding[][]): Finding[] {
  const [fresh = []] = pools;
  const wanted = fresh.filter(isSeatFirst);
  const seated = fill(pools, wanted);
  if (wanted.length === 0) {
    return seated;
  }
  // What the quiz would be with nothing seated early, and with no such card at all.
  const plain = fill(pools, []);
  const without = fill(
    pools.map((pool) => pool.filter((finding) => !isSeatFirst(finding))),
    [],
  );

  return [plain, without].reduce((best, other) => (isWorse(best, other) ? other : best), seated);
}

export function pickCards(findings: Finding[], history: PlayHistory, rng: Rng): PickResult {
  const picked = fillWithSeats(freshThenStale(rng.shuffle(findings), history));
  const result: PickResult = {
    picked: rng.shuffle(picked),
    partial: picked.length < TEMPLATES.cardsPerQuiz,
  };

  return result;
}
