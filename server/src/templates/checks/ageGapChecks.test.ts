import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { CHECK_ID } from '../../consts/templates.consts';
import type { CheckId, Finding } from '../../types/templates.types';
import { parentSiblings } from './ageGapChecks';
import { createRng } from '../../utils/random.utils';
import { renderCard } from '../render/renderCard';
import { contextOf, tracksWithYears } from './checks.fixtures';

function truthOf(finding: Finding | undefined): boolean | null {
  return finding?.answer.format === CARD_FORMAT.swipe ? finding.answer.truth : null;
}

const SEEDS = Array.from({ length: 20 }, (_, index) => `s${index}`);
// Extra songs that give a playlist both a true and a false pair, without touching the pair under test.
const PARENT_COMPANIONS = [1900, 1901, 1915, 1916, 1930, 1931];
const SIBLINGS_COMPANIONS = [1900, 1902, 1908, 1910];

function findingsOverSeeds(years: number[]): Finding[] {
  return SEEDS.flatMap((seed) => parentSiblings(contextOf(tracksWithYears(years), seed)));
}

function firstPairTruths(checkId: CheckId, gap: number, companions: number[]): (boolean | null)[] {
  const truths = findingsOverSeeds([1980, 1980 + gap, ...companions])
    .filter((finding) => finding.checkId === checkId)
    .filter((finding) => finding.trackNumbers.every((number) => number <= 2))
    .map(truthOf);

  return [...new Set(truths)];
}

describe('parentSiblings', () => {
  it.each([
    [0, null],
    [13, null],
    [14, false],
    [20, false],
    [21, null],
    [23, null],
    [25, null],
    [26, true],
    [40, true],
  ])('a parent card is never obviously false: gap %i gives %s', (gap, truth) => {
    const expected = truth === null ? [] : [truth];

    expect(firstPairTruths(CHECK_ID.parent, gap, PARENT_COMPANIONS)).toEqual(expected);
  });

  it.each([
    [0, true],
    [3, true],
    [4, null],
    [5, null],
    [6, false],
    [12, false],
    [13, null],
    [40, null],
  ])('a siblings card is never obviously false: gap %i gives %s', (gap, truth) => {
    const expected = truth === null ? [] : [truth];

    expect(firstPairTruths(CHECK_ID.siblings, gap, SIBLINGS_COMPANIONS)).toEqual(expected);
  });

  it('parent and siblings offer as many true cards as false', () => {
    const years = [1970, 1972, 1980, 1981, 1988, 1995, 2003, 2010];
    for (const seed of SEEDS) {
      const findings = parentSiblings(contextOf(tracksWithYears(years), seed));
      for (const checkId of [CHECK_ID.parent, CHECK_ID.siblings]) {
        const truths = findings.filter((finding) => finding.checkId === checkId).map(truthOf);
        const trueCount = truths.filter((truth) => truth === true).length;
        const falseCount = truths.filter((truth) => truth === false).length;

        expect(trueCount).toBeGreaterThan(0);
        expect(falseCount).toBe(trueCount);
        expect(truths.length).toBeLessThanOrEqual(TEMPLATES.maxPairsPerCheck);
      }
    }
  });

  it.each([[[2000, 2001, 2002]], [[1970, 2000]]])(
    'no parent or siblings card when only one answer is possible: %j',
    (years) => {
      expect(findingsOverSeeds(years)).toEqual([]);
    },
  );

  it('no siblings card when one song makes every false pair', () => {
    const findings = findingsOverSeeds([2000, 2011, 2011, 2012, 2015, 2015, 2016]);

    expect(findings.filter((finding) => finding.checkId === CHECK_ID.siblings)).toEqual([]);
  });

  it('no parent card when one song makes every true pair', () => {
    const findings = findingsOverSeeds([1970, 1984, 1985, 2000, 2001, 2002]);

    expect(findings.filter((finding) => finding.checkId === CHECK_ID.parent)).toEqual([]);
  });

  it('fitting pairs are found in a big playlist', () => {
    const years = [...Array.from({ length: 40 }, () => 2000), 1970, 1970, 1984, 1984];
    const missed = SEEDS.filter((seed) => {
      const truths = parentSiblings(contextOf(tracksWithYears(years), seed))
        .filter((finding) => finding.checkId === CHECK_ID.parent)
        .map(truthOf);

      return !truths.includes(true) || !truths.includes(false);
    });

    expect(missed).toEqual([]);
  });

  it('a parent card asks about 23 years and its reveal states the real gap', () => {
    const tracks = tracksWithYears([1980, 2006, ...PARENT_COMPANIONS]);
    const parent = SEEDS.flatMap((seed) => parentSiblings(contextOf(tracks, seed))).find(
      (finding) =>
        finding.checkId === CHECK_ID.parent && finding.trackNumbers.every((number) => number <= 2),
    );
    if (!parent) {
      throw new Error('expected a parent finding');
    }

    for (const seed of SEEDS) {
      const ctx = { tracks, rng: createRng(seed), anchors: [] };
      const { card, reveal } = renderCard(parent, 'c', ctx);

      expect(card.text).toContain('at least 23 years');
      expect(reveal.explanation).toBe('"Song 1" is from 1980, "Song 2" from 2006: 26 years apart.');
    }
  });

  it('a siblings reveal keeps to the two years', () => {
    const tracks = tracksWithYears([1980, 1982, ...SIBLINGS_COMPANIONS]);
    const siblings = SEEDS.flatMap((seed) => parentSiblings(contextOf(tracks, seed))).find(
      (finding) =>
        finding.checkId === CHECK_ID.siblings &&
        finding.trackNumbers.every((number) => number <= 2),
    );
    const ctx = { tracks, rng: createRng('s'), anchors: [] };

    expect(siblings && renderCard(siblings, 'c', ctx).reveal.explanation).toBe(
      '"Song 1" is from 1980, "Song 2" from 1982.',
    );
  });

  it('a 30-year gap is a true parent card naming the older song first', () => {
    const findings = findingsOverSeeds([2000, 1970, ...PARENT_COMPANIONS]);
    const parent = findings.find(
      (finding) =>
        finding.checkId === CHECK_ID.parent && finding.trackNumbers.every((number) => number <= 2),
    );

    expect(truthOf(parent)).toBe(true);
    expect(parent?.trackNumbers).toEqual([2, 1]);
  });
});
