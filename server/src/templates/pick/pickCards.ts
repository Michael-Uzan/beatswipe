import { TEMPLATES } from '../../config/templates.config';
import { fingerprintOf } from '../fingerprint';
import { fitsRules, isNear, RELAX_LEVELS } from './pickRules';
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

export function pickCards(findings: Finding[], history: PlayHistory, rng: Rng): PickResult {
  const pools = freshThenStale(rng.shuffle(findings), history);
  const picked: Finding[] = [];
  for (const level of RELAX_LEVELS) {
    for (const pool of pools) {
      takeNearFirst(pool, picked, level);
      take(pool, picked, level, TEMPLATES.cardsPerQuiz);
    }
  }
  const result: PickResult = {
    picked: rng.shuffle(picked),
    partial: picked.length < TEMPLATES.cardsPerQuiz,
  };

  return result;
}
