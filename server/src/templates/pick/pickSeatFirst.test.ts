import { CARD_FORMAT } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { TEMPLATES } from '../../config/templates.config';
import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import type { Finding, PlayHistory } from '../../types/templates.types';
import { createRng } from '../../utils/random.utils';
import { fingerprintOf } from '../fingerprint';
import { formatCounts, NO_HISTORY, pickFinding, PLAIN_MIX } from './pick.fixtures';
import { pickCards } from './pickCards';

const SEEDS = Array.from({ length: 50 }, (_, index) => `seat-${index}`);
const FULL_MIX = { swipe: 5, single: 3, multi: 2 };

// Check ids from the middle of the list would collide with the missing-word card.
function plain(index: number, spec: Parameters<typeof pickFinding>[1]): Finding {
  const finding = pickFinding(index, spec);

  return finding.checkId === CHECK_ID.sharedBlank
    ? { ...finding, checkId: CHECK_ID.artistMost }
    : finding;
}

function missingWord(tracks = [90, 91]): Finding {
  return {
    ...pickFinding(40, { format: CARD_FORMAT.single, tracks }),
    checkId: CHECK_ID.sharedBlank,
    usedFacts: [FACT_KEY.chorus],
  };
}

function bulk(format: Finding['answer']['format'], count: number, start: number): Finding[] {
  return Array.from({ length: count }, (_, index) => plain(start + index, { format }));
}

function fillers(): Finding[] {
  return [...bulk(CARD_FORMAT.swipe, 14, 0), ...bulk(CARD_FORMAT.single, 8, 14)];
}

function multi(index: number, tracks: number[]): Finding {
  return { ...plain(index, { format: CARD_FORMAT.multi, tracks }), usedFacts: [FACT_KEY.chorus] };
}

function quizzes(pool: Finding[], history: PlayHistory = NO_HISTORY): Finding[][] {
  return SEEDS.map((seed) => pickCards(pool, history, createRng(seed), PLAIN_MIX).picked);
}

describe('pickCards: cards seated first', () => {
  it('the missing-word card is the seated-first kind, set in config', () => {
    expect(TEMPLATES.seatFirstChecks).toContain(CHECK_ID.sharedBlank);
  });

  it('a fresh missing-word card is not left to chance among the other singles', () => {
    const card = missingWord();
    const pool = [...fillers(), ...bulk(CARD_FORMAT.multi, 2, 22), card];

    for (const picked of quizzes(pool)) {
      expect(picked).toContain(card);
      expect(formatCounts(picked)).toEqual(FULL_MIX);
    }
  });

  it('a missing-word card from a recent quiz is not forced back in', () => {
    const card = missingWord();
    const history = { recent: [{ fingerprints: [fingerprintOf(card)], anchorIds: [] }] };
    const pool = [...fillers(), ...bulk(CARD_FORMAT.multi, 2, 22), card];

    for (const picked of quizzes(pool, history)) {
      expect(picked).not.toContain(card);
    }
  });

  it('a multi pair that leaves room is preferred over one that blocks the missing-word card', () => {
    const card = missingWord();
    const pool = [...fillers(), card, multi(22, [90]), multi(23, [95]), multi(24, [96])];

    for (const picked of quizzes(pool)) {
      expect(picked).toContain(card);
      expect(formatCounts(picked)).toEqual(FULL_MIX);
    }
  });

  it('two multi cards are kept when every pair blocks the missing-word card', () => {
    const card = missingWord();
    const pool = [...fillers(), card, multi(22, [90]), multi(23, [91])];

    for (const picked of quizzes(pool)) {
      expect(picked).not.toContain(card);
      expect(formatCounts(picked)).toEqual(FULL_MIX);
    }
  });

  it('is dropped when seating it would cost the quiz its tenth card', () => {
    const card = missingWord();
    // Exactly 10 other cards; one swipe reveals the missing word, so it cannot sit beside it.
    const reveals = { extraFacts: [{ trackNumber: 90, key: FACT_KEY.chorus }] };
    const others = [
      ...bulk(CARD_FORMAT.swipe, 5, 0).map((one, i) => (i === 0 ? { ...one, ...reveals } : one)),
      ...bulk(CARD_FORMAT.single, 3, 5),
      ...bulk(CARD_FORMAT.multi, 2, 8),
    ];

    for (const picked of quizzes([...others, card])) {
      expect(formatCounts(picked)).toEqual(FULL_MIX);
    }
  });
});
