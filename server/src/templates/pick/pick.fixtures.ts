import { CARD_FORMAT, TOPIC } from '@beatswipe/shared';
import type { CardFormat, Topic } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { CHECK_ID, DIFFICULTY } from '../../consts/templates.consts';
import type { CardAnswer, Finding, PlayHistory } from '../../types/templates.types';

const ALL_IDS = Object.values(CHECK_ID);
const seenFamilies = new Set<string>();
const leaders = ALL_IDS.filter((id) => {
  const family = TEMPLATES.checkFamilies[id] ?? id;
  const isLeader = !seenFamilies.has(family);
  seenFamilies.add(family);

  return isLeader;
});
// Same-family ids go last so neighbouring fixture indexes never clash on a family.
const CHECK_IDS = [...leaders, ...ALL_IDS.filter((id) => !leaders.includes(id))];
const TOPICS = Object.values(TOPIC);

function itemAt<T>(items: readonly T[], index: number): T {
  const item = items[index % items.length];
  if (item === undefined) {
    throw new Error(`fixture has no item ${index}`);
  }

  return item;
}

export const NO_HISTORY: PlayHistory = { recent: [] };

interface FindingSpec {
  format?: CardFormat;
  truth?: boolean;
  topic?: Topic;
  near?: boolean;
  anchorId?: string | null;
  tracks?: number[];
}

function answerOf(format: CardFormat, truth: boolean): CardAnswer {
  if (format === CARD_FORMAT.swipe) {
    return { format, truth };
  }
  if (format === CARD_FORMAT.single) {
    return { format, options: [], correctId: 'a' };
  }

  return { format, options: [], correctIds: ['a', 'b'] };
}

// Every finding gets its own check id and track unless the spec says otherwise.
export function pickFinding(index: number, spec: FindingSpec = {}): Finding {
  const format = spec.format ?? CARD_FORMAT.swipe;
  const tracks = spec.tracks ?? [index + 1];
  const finding: Finding = {
    checkId: itemAt(CHECK_IDS, index),
    topic: spec.topic ?? itemAt(TOPICS, index),
    trackNumbers: tracks,
    trackIsrcs: tracks.map((track) => `ISRC${track}`),
    answer: answerOf(format, spec.truth ?? index % 2 === 0),
    slots: {},
    difficulty: spec.near ? DIFFICULTY.near : DIFFICULTY.obvious,
    anchorId: spec.anchorId ?? null,
    anchorWorld: null,
    usedFacts: [],
  };

  return finding;
}

// A pool with more of every format than a quiz needs: 8 swipe, 5 single, 4 multi.
export function richFindings(start = 0): Finding[] {
  const formats: CardFormat[] = [
    ...Array<CardFormat>(8).fill(CARD_FORMAT.swipe),
    ...Array<CardFormat>(5).fill(CARD_FORMAT.single),
    ...Array<CardFormat>(4).fill(CARD_FORMAT.multi),
  ];
  const findings = formats.map((format, offset) =>
    pickFinding(start + offset, { format, near: offset % 5 === 1 }),
  );

  return findings;
}

// Exactly one quiz worth: 5 swipe (3 true, 2 false), 3 single, 2 multi.
export function exactQuiz(start = 0): Finding[] {
  const formats: CardFormat[] = [
    ...Array<CardFormat>(5).fill(CARD_FORMAT.swipe),
    ...Array<CardFormat>(3).fill(CARD_FORMAT.single),
    ...Array<CardFormat>(2).fill(CARD_FORMAT.multi),
  ];
  const findings = formats.map((format, offset) => pickFinding(start + offset, { format }));

  return findings;
}

export function formatCounts(findings: Finding[]): Record<CardFormat, number> {
  const counts = { swipe: 0, single: 0, multi: 0 };
  for (const finding of findings) {
    counts[finding.answer.format] += 1;
  }

  return counts;
}
