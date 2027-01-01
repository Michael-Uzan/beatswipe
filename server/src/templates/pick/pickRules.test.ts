import { CARD_FORMAT, TOPIC } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import type { Finding } from '../../types/templates.types';
import { contextOf, quizTrack } from '../checks/checks.fixtures';
import { longestShortest } from '../checks/statsChecks';
import { createRng } from '../../utils/random.utils';
import { exactQuiz, NO_HISTORY, pickFinding, PLAIN_MIX } from './pick.fixtures';
import { pickCards } from './pickCards';
import { fitsRules, RELAX_LEVELS } from './pickRules';

const [STRICT, TOPIC_RELAXED, FORMAT_RELAXED, TRACK_RELAXED, LOOSEST] = RELAX_LEVELS;

describe('fitsRules', () => {
  it('a check gives one card, even with every rule relaxed', () => {
    const first = pickFinding(0);
    const sameCheck = { ...pickFinding(1), checkId: first.checkId };

    expect(fitsRules([first], sameCheck, LOOSEST, PLAIN_MIX)).toBe(false);
  });

  it('an anchor is used once per quiz', () => {
    const first = { ...pickFinding(0), anchorId: 'bolt-100m' };
    const again = { ...pickFinding(1), anchorId: 'bolt-100m' };
    const other = { ...pickFinding(2), anchorId: 'stairway' };

    expect(fitsRules([first], again, LOOSEST, PLAIN_MIX)).toBe(false);
    expect(fitsRules([first], other, LOOSEST, PLAIN_MIX)).toBe(true);
  });

  it('nothing fits a full quiz', () => {
    expect(fitsRules(exactQuiz(), pickFinding(30), LOOSEST, PLAIN_MIX)).toBe(false);
  });

  it('swipes stay within one of half true', () => {
    const threeTrue = [0, 1, 2].map((index) => pickFinding(index, { truth: true }));

    expect(fitsRules(threeTrue, pickFinding(3, { truth: true }), STRICT, PLAIN_MIX)).toBe(false);
    expect(fitsRules(threeTrue, pickFinding(3, { truth: false }), STRICT, PLAIN_MIX)).toBe(true);
  });

  it('at most 3 near misses while the card mix holds', () => {
    const near = [0, 1, 2].map((index) =>
      pickFinding(index, { format: CARD_FORMAT.single, near: true }),
    );
    const fourth = pickFinding(3, { format: CARD_FORMAT.multi, near: true });

    expect(fitsRules(near, fourth, STRICT, PLAIN_MIX)).toBe(false);
    expect(fitsRules(near, fourth, FORMAT_RELAXED, PLAIN_MIX)).toBe(true);
  });

  it('at most 3 cards per topic until topic spread relaxes', () => {
    const lyrics = [0, 1, 2].map((index) => pickFinding(index, { topic: TOPIC.lyrics }));
    const fourth = pickFinding(3, { format: CARD_FORMAT.single, topic: TOPIC.lyrics });

    expect(fitsRules(lyrics, fourth, STRICT, PLAIN_MIX)).toBe(false);
    expect(fitsRules(lyrics, fourth, TOPIC_RELAXED, PLAIN_MIX)).toBe(true);
  });

  it('a track is in at most 3 cards until the track cap relaxes', () => {
    const formats = [CARD_FORMAT.swipe, CARD_FORMAT.single, CARD_FORMAT.multi];
    const onTrackOne = formats.map((format, index) => pickFinding(index, { format, tracks: [1] }));
    const fourth = pickFinding(3, { format: CARD_FORMAT.single, tracks: [1, 2] });

    expect(fitsRules(onTrackOne, fourth, FORMAT_RELAXED, PLAIN_MIX)).toBe(false);
    expect(fitsRules(onTrackOne, fourth, LOOSEST, PLAIN_MIX)).toBe(true);
  });

  it('two cards on the same song fact are not picked together', () => {
    const first = { ...pickFinding(0), usedFacts: [FACT_KEY.chorus] };
    const second = { ...pickFinding(1), usedFacts: [FACT_KEY.chorus], trackNumbers: [1] };
    const otherTrack = { ...pickFinding(2), usedFacts: [FACT_KEY.chorus], trackNumbers: [2] };
    const first1 = { ...first, trackNumbers: [1] };

    expect(fitsRules([first1], second, TRACK_RELAXED, PLAIN_MIX)).toBe(false);
    expect(fitsRules([first1], otherTrack, TRACK_RELAXED, PLAIN_MIX)).toBe(true);
  });

  it('the fact rule is the last one to relax', () => {
    const first = { ...pickFinding(0), usedFacts: [FACT_KEY.chorus], trackNumbers: [1] };
    const second = { ...pickFinding(1), usedFacts: [FACT_KEY.chorus], trackNumbers: [1] };

    expect(RELAX_LEVELS.slice(0, -1).every((level) => level.factSpread)).toBe(true);
    expect(fitsRules([first], second, LOOSEST, PLAIN_MIX)).toBe(true);
  });

  it('two DJ cards never share a quiz', () => {
    const mix = { ...pickFinding(0), checkId: CHECK_ID.djMix };
    const stops = { ...pickFinding(1), checkId: CHECK_ID.dancefloorStops };

    expect(fitsRules([mix], stops, LOOSEST, PLAIN_MIX)).toBe(false);
  });

  it('a quiz short on families ends partial, not stuck', () => {
    const sides = [CHECK_ID.oldest, CHECK_ID.newest];
    const findings = sides.map((checkId, index) => ({ ...pickFinding(index), checkId }));
    const { picked, partial } = pickCards(findings, NO_HISTORY, createRng('families'), PLAIN_MIX);

    expect(picked).toHaveLength(1);
    expect(partial).toBe(true);
  });
});

describe('a reveal that names another song', () => {
  const tracks = [300, 200, 100].map((durationSec, index) => quizTrack(index + 1, { durationSec }));
  const findings = longestShortest(contextOf(tracks));
  const swipeOn = (checkId: string, number: number): Finding =>
    findings.find(
      (finding) =>
        finding.checkId === checkId &&
        finding.answer.format === CARD_FORMAT.swipe &&
        finding.trackNumbers[0] === number,
    ) as Finding;
  // Song 1 is the longest, so "song 2 is the longest" reveals song 1's length.
  const naming = swipeOn(CHECK_ID.longest, 2);
  const lengthCardOn = (number: number): Finding => ({
    ...pickFinding(0),
    usedFacts: [FACT_KEY.length],
    trackNumbers: [number],
  });

  it('never joins a card about that song’s length, even with every rule relaxed', () => {
    expect(fitsRules([lengthCardOn(1)], naming, LOOSEST, PLAIN_MIX)).toBe(false);
    expect(fitsRules([naming], lengthCardOn(1), LOOSEST, PLAIN_MIX)).toBe(false);
  });

  it('still joins a card about a different song’s length', () => {
    expect(fitsRules([naming], lengthCardOn(3), LOOSEST, PLAIN_MIX)).toBe(true);
  });
});
