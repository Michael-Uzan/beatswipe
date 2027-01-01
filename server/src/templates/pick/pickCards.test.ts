import { CARD_FORMAT, TOPIC } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { FACT_KEY } from '../../consts/templates.consts';
import { TEMPLATES } from '../../config/templates.config';
import { createRng } from '../../utils/random.utils';
import { fingerprintOf } from '../fingerprint';
import {
  exactQuiz,
  formatCounts,
  NO_HISTORY,
  pickFinding,
  richFindings,
  PLAIN_MIX,
} from './pick.fixtures';
import { pickCards } from './pickCards';
import type { CardAnswer, Finding, PlayHistory } from '../../types/templates.types';

const SAME_SONG_CARDS = 4;
const MIX_SEEDS = Array.from({ length: 50 }, (_, index) => `mix-${index}`);

function seenIn(findings: Finding[]): PlayHistory['recent'][number] {
  const quiz = { fingerprints: findings.map(fingerprintOf), anchorIds: [] };

  return quiz;
}

function checkIdsOf(findings: Finding[]): string[] {
  return findings.map((finding) => finding.checkId).sort();
}

function bulk(format: CardAnswer['format'], count: number, start: number): Finding[] {
  return Array.from({ length: count }, (_, index) => pickFinding(start + index, { format }));
}

function multiCount(picked: Finding[]): number {
  return formatCounts(picked).multi;
}

// Swipes and singles on their own tracks and checks, enough to fill every seat without a multi.
function fillers(): Finding[] {
  return [...bulk(CARD_FORMAT.swipe, 14, 0), ...bulk(CARD_FORMAT.single, 8, 14)];
}

// Three multi cards where the first shares a song fact with both others.
function clashingMultis(): Finding[] {
  return [[91, 92], [91], [92]].map((tracks, index) => ({
    ...pickFinding(22 + index, { format: CARD_FORMAT.multi, tracks }),
    usedFacts: [FACT_KEY.chorus],
  }));
}

describe('pickCards', () => {
  it('swipes and singles do not fill the seats before the multi cards get one', () => {
    const pool = [
      ...bulk(CARD_FORMAT.swipe, 40, 0),
      ...bulk(CARD_FORMAT.single, 10, 40),
      ...bulk(CARD_FORMAT.multi, 2, 50),
    ];
    const mixes = MIX_SEEDS.map((seed) =>
      formatCounts(pickCards(pool, NO_HISTORY, createRng(seed), PLAIN_MIX).picked),
    );

    expect(mixes).toEqual(MIX_SEEDS.map(() => ({ swipe: 5, single: 3, multi: 2 })));
  });

  it('a playlist with one multi card or none still gets 10 cards', () => {
    const one = [...fillers(), ...bulk(CARD_FORMAT.multi, 1, 22)];
    for (const seed of MIX_SEEDS) {
      const single = pickCards(one, NO_HISTORY, createRng(seed), PLAIN_MIX);
      const none = pickCards(fillers(), NO_HISTORY, createRng(seed), PLAIN_MIX);

      expect(single.picked).toHaveLength(10);
      expect(multiCount(single.picked)).toBe(1);
      expect(none.picked).toHaveLength(10);
      expect(none.partial).toBe(false);
    }
  });

  it('one multi card that clashes with the rest does not cost the quiz its second', () => {
    const pool = [...fillers(), ...clashingMultis()];
    const counts = MIX_SEEDS.map((seed) =>
      multiCount(pickCards(pool, NO_HISTORY, createRng(seed), PLAIN_MIX).picked),
    );

    expect(counts).toEqual(MIX_SEEDS.map(() => 2));
  });

  it('a multi card from a recent quiz does not beat a fresh one', () => {
    const multis = bulk(CARD_FORMAT.multi, 3, 22);
    const seen = multis.slice(0, 1);
    const history = { recent: [seenIn(seen)] };
    for (const seed of MIX_SEEDS) {
      const { picked } = pickCards([...fillers(), ...multis], history, createRng(seed), PLAIN_MIX);

      expect(picked).not.toContain(seen[0]);
      expect(multiCount(picked)).toBe(2);
    }
  });

  it('a seen multi card is not paired up while two fresh ones fit together', () => {
    const seen = pickFinding(25, { format: CARD_FORMAT.multi });
    const history = { recent: [seenIn([seen])] };
    const pool = [...fillers(), ...clashingMultis(), seen];
    for (const seed of MIX_SEEDS) {
      expect(pickCards(pool, history, createRng(seed), PLAIN_MIX).picked).not.toContain(seen);
    }
  });

  it.each([
    [2, { swipe: 4, single: 2, multi: 2 }],
    [3, { swipe: 3, single: 2, multi: 2 }],
  ] as const)(
    'does not overfill a quiz that leaves room for %i guess cards',
    (guesses, expected) => {
      const mix = TEMPLATES.cardMixes[guesses];
      const { picked, partial } = pickCards(richFindings(), NO_HISTORY, createRng('mix'), mix);

      expect(partial).toBe(false);
      expect(formatCounts(picked)).toEqual(expected);
    },
  );

  it('picks 5 swipe 3 single 2 multi when available', () => {
    const { picked, partial } = pickCards(richFindings(), NO_HISTORY, createRng('mix'), PLAIN_MIX);
    const swipes = picked.flatMap((finding) =>
      finding.answer.format === CARD_FORMAT.swipe ? [finding.answer.truth] : [],
    );
    const trueSwipes = swipes.filter(Boolean).length;
    const nearCards = picked.filter((finding) => finding.difficulty === 'near').length;

    expect(partial).toBe(false);
    expect(formatCounts(picked)).toEqual({ swipe: 5, single: 3, multi: 2 });
    expect(Math.abs(trueSwipes - (swipes.length - trueSwipes))).toBeLessThanOrEqual(1);
    expect(nearCards).toBeGreaterThanOrEqual(2);
    expect(nearCards).toBeLessThanOrEqual(3);
    expect(new Set(checkIdsOf(picked)).size).toBe(10);
  });

  it('never more than 3 anchor cards', () => {
    const anchored = richFindings().map((finding, index) => ({
      ...finding,
      anchorId: `anchor-${index}`,
    }));
    const { picked } = pickCards(anchored, NO_HISTORY, createRng('anchors'), PLAIN_MIX);

    expect(picked.filter((finding) => finding.anchorId !== null)).toHaveLength(3);
  });

  it('a fingerprint from the last 7 quizzes is skipped', () => {
    const seen = pickFinding(0, { format: CARD_FORMAT.swipe });
    const quiz = [seen, ...exactQuiz().slice(1)];
    const spare = pickFinding(20, { format: CARD_FORMAT.swipe, truth: true });
    const recent = [...Array.from({ length: 6 }, () => seenIn([])), seenIn([seen])];
    const { picked } = pickCards([...quiz, spare], { recent }, createRng('skip'), PLAIN_MIX);

    expect(picked).not.toContain(seen);
    expect(picked).toContain(spare);
  });

  it('an anchor from recent quizzes is skipped, even on another check', () => {
    const quiz = exactQuiz();
    const anchored = { ...pickFinding(20, { truth: true }), anchorId: 'bolt-100m' };
    const recent = [{ fingerprints: [], anchorIds: ['bolt-100m'] }];
    const { picked } = pickCards(
      [anchored, ...quiz],
      { recent },
      createRng('anchor-seen'),
      PLAIN_MIX,
    );

    expect(picked).not.toContain(anchored);
    expect(picked).toHaveLength(10);
  });

  it('the 8th replay of a small playlist still gets 10 cards from least-recently-seen', () => {
    const newer = exactQuiz(0);
    const older = exactQuiz(10);
    const recent = [...Array.from({ length: 6 }, () => seenIn(newer)), seenIn(older)];
    const { picked, partial } = pickCards(
      [...newer, ...older],
      { recent },
      createRng('replay'),
      PLAIN_MIX,
    );

    expect(partial).toBe(false);
    expect(checkIdsOf(picked)).toEqual(checkIdsOf(older));
  });

  it('relaxes topic spread before format mix', () => {
    const crowded = exactQuiz().map((finding) => ({ ...finding, topic: TOPIC.lyrics }));
    const otherSingles = [TOPIC.musicTheory, TOPIC.stories, TOPIC.songStats].map((topic, index) =>
      pickFinding(20 + index, { format: CARD_FORMAT.single, topic }),
    );
    const { picked, partial } = pickCards(
      [...crowded, ...otherSingles],
      NO_HISTORY,
      createRng('relax'),
      PLAIN_MIX,
    );

    expect(partial).toBe(false);
    expect(formatCounts(picked)).toEqual({ swipe: 5, single: 3, multi: 2 });
    expect(picked.filter((finding) => finding.topic === TOPIC.lyrics).length).toBeGreaterThan(3);
  });

  it('relaxes the track cap last', () => {
    const sameTrack = exactQuiz().map((finding) => ({
      ...finding,
      trackNumbers: [1],
      trackIsrcs: ['ISRC1'],
    }));
    const { picked, partial } = pickCards(sameTrack, NO_HISTORY, createRng('track'), PLAIN_MIX);

    expect(partial).toBe(false);
    expect(picked).toHaveLength(10);
  });

  it('returns partial when fewer than 10 can be picked', () => {
    const { picked, partial } = pickCards(
      exactQuiz().slice(0, 4),
      NO_HISTORY,
      createRng('few'),
      PLAIN_MIX,
    );

    expect(partial).toBe(true);
    expect(picked).toHaveLength(4);
  });

  it('same seed, same picks', () => {
    const findings = [...richFindings(), ...exactQuiz(20)];
    const first = pickCards(findings, NO_HISTORY, createRng('seed'), PLAIN_MIX);
    const second = pickCards(findings, NO_HISTORY, createRng('seed'), PLAIN_MIX);
    const other = pickCards(findings, NO_HISTORY, createRng('other-seed'), PLAIN_MIX);

    expect(second.picked).toEqual(first.picked);
    expect(other.picked).not.toEqual(first.picked);
  });

  it('two cards on the same song fact are not picked together', () => {
    const pool = richFindings().map((finding, index) =>
      index < SAME_SONG_CARDS
        ? { ...finding, trackNumbers: [99], usedFacts: [FACT_KEY.chorus] }
        : finding,
    );
    const { picked } = pickCards(pool, NO_HISTORY, createRng('fact'), PLAIN_MIX);
    const onSong = picked.filter((finding) => finding.trackNumbers.includes(99));

    expect(picked).toHaveLength(10);
    expect(onSong.length).toBeLessThanOrEqual(1);
  });

  it('the fact rule gives way only when 10 cards cannot be found otherwise', () => {
    const overlapping = richFindings().map((finding) => ({
      ...finding,
      trackNumbers: [1],
      usedFacts: [FACT_KEY.chorus],
    }));
    const { picked, partial } = pickCards(overlapping, NO_HISTORY, createRng('fact'), PLAIN_MIX);

    expect(partial).toBe(false);
    expect(picked).toHaveLength(10);
  });
});
