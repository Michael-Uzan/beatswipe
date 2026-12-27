import { describe, expect, it } from 'vitest';

import { CARD_FORMAT, TOPIC } from '@beatswipe/shared';

import { ANCHOR_KIND, COMPARISON, MEASURE_UNIT } from '../../consts/anchor.consts';
import type { Measure } from '../../types/anchor.types';
import type { Finding } from '../../types/templates.types';
import {
  TEST_BAND,
  TEST_LAUNCH,
  TEST_PACE,
  TEST_ROUND,
  TEST_SILENCE,
  TEST_STRINGS,
} from './anchors.fixtures';
import { compareToAnchor } from './compareToAnchor';

function measure(kind: Measure['kind'], unit: Measure['unit'], value: number): Measure {
  return {
    kind,
    unit,
    value,
    label: '"Song 1"',
    perTrack: true,
    trackNumbers: [1],
    trackIsrcs: ['I1'],
    topic: TOPIC.songStats,
  };
}

function truthOf(finding: Finding | null): boolean | null {
  return finding?.answer.format === CARD_FORMAT.swipe ? finding.answer.truth : null;
}

function seconds(value: number): Measure {
  return measure(ANCHOR_KIND.duration, MEASURE_UNIT.seconds, value);
}

function bpm(value: number): Measure {
  return measure(ANCHOR_KIND.rate, MEASURE_UNIT.bpm, value);
}

describe('compareToAnchor', () => {
  it('a 3:05 song against a 3:00 boxing round gives no card (inside margin)', () => {
    expect(compareToAnchor(seconds(185), TEST_ROUND, COMPARISON.more)).toBeNull();
    expect(truthOf(compareToAnchor(seconds(250), TEST_ROUND, COMPARISON.more))).toBe(true);
    expect(truthOf(compareToAnchor(seconds(250), TEST_ROUND, COMPARISON.less))).toBe(false);
  });

  it('a range anchor fires only well outside the range', () => {
    expect(compareToAnchor(bpm(125), TEST_PACE, COMPARISON.outside)).toBeNull();
    expect(compareToAnchor(bpm(101), TEST_PACE, COMPARISON.inside)).toBeNull();
    expect(truthOf(compareToAnchor(bpm(133), TEST_PACE, COMPARISON.outside))).toBe(true);
    expect(truthOf(compareToAnchor(bpm(110), TEST_PACE, COMPARISON.inside))).toBe(true);
    expect(compareToAnchor(bpm(110), TEST_PACE, COMPARISON.more)).toBeNull();
  });

  it("the anchor's own year gives no before/after card", () => {
    const year = (value: number): Measure => measure(ANCHOR_KIND.year, MEASURE_UNIT.year, value);

    expect(compareToAnchor(year(1981), TEST_LAUNCH, COMPARISON.before)).toBeNull();
    expect(truthOf(compareToAnchor(year(1980), TEST_LAUNCH, COMPARISON.before))).toBe(true);
    expect(truthOf(compareToAnchor(year(1982), TEST_LAUNCH, COMPARISON.before))).toBe(false);
  });

  it('fits-times count is computed, never rounded up', () => {
    const finding = compareToAnchor(seconds(539), TEST_ROUND, COMPARISON.fitsTimes);

    expect(finding?.slots.n).toBe('2');
    expect(truthOf(finding)).toBe(true);
    expect(compareToAnchor(seconds(150), TEST_ROUND, COMPARISON.fitsTimes)).toBeNull();
  });

  it('fact-kind anchors keep their fixed truth', () => {
    const finding = compareToAnchor(seconds(200), TEST_SILENCE, COMPARISON.fact);

    expect(truthOf(finding)).toBe(true);
    expect(
      truthOf(compareToAnchor(seconds(200), { ...TEST_SILENCE, truth: false }, COMPARISON.fact)),
    ).toBe(false);
  });

  it('a measure of another kind never compares and the finding carries the anchor', () => {
    expect(compareToAnchor(seconds(200), TEST_STRINGS, COMPARISON.more)).toBeNull();
    const finding = compareToAnchor(
      measure(ANCHOR_KIND.span, MEASURE_UNIT.yearsOld, 30),
      TEST_BAND,
      COMPARISON.more,
    );

    expect(finding?.anchorId).toBe('testBand');
    expect(finding?.anchorWorld).toBe(TEST_BAND.world);
    expect(finding?.usedFacts).toEqual([]);
    expect(finding?.slots.comparison).toBe(COMPARISON.more);
  });

  it('writer counts never give a false or "fewer than" card (credit lists may be incomplete)', () => {
    const one = measure(ANCHOR_KIND.count, MEASURE_UNIT.writers, 1);
    const many = measure(ANCHOR_KIND.count, MEASURE_UNIT.writers, 13);

    expect(compareToAnchor(one, TEST_STRINGS, COMPARISON.less)).toBeNull();
    expect(compareToAnchor(one, TEST_STRINGS, COMPARISON.more)).toBeNull();
    expect(compareToAnchor(many, TEST_STRINGS, COMPARISON.less)).toBeNull();
    expect(truthOf(compareToAnchor(many, TEST_STRINGS, COMPARISON.more))).toBe(true);
  });
});
