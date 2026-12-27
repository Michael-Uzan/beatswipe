import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { CHECK_ID } from '../../consts/templates.consts';
import type { Finding } from '../../types/templates.types';
import { contextOf, TEST_YEAR, tracksWithYears } from './checks.fixtures';
import { ageAnchorLegal, generation, parentSiblings } from './releaseAgeChecks';

function truthOf(finding: Finding | undefined): boolean | null {
  return finding?.answer.format === CARD_FORMAT.swipe ? finding.answer.truth : null;
}

describe('ageAnchorLegal', () => {
  it('a song aged 21 gives no drinking-age card', () => {
    expect(ageAnchorLegal(contextOf(tracksWithYears([TEST_YEAR - 21])))).toEqual([]);
  });

  it('old songs can drink and young ones cannot', () => {
    const [old] = ageAnchorLegal(contextOf(tracksWithYears([TEST_YEAR - 30])));
    const [young] = ageAnchorLegal(contextOf(tracksWithYears([TEST_YEAR - 10])));

    expect(truthOf(old)).toBe(true);
    expect(truthOf(young)).toBe(false);
  });
});

describe('parentSiblings', () => {
  it('parent gap of 19 gives no card', () => {
    const findings = parentSiblings(contextOf(tracksWithYears([1980, 1999])));

    expect(findings.some((finding) => finding.checkId === CHECK_ID.parent)).toBe(false);
  });

  it('a 30-year gap is a true parent card naming the older song first', () => {
    const findings = parentSiblings(contextOf(tracksWithYears([2000, 1970])));
    const parent = findings.find((finding) => finding.checkId === CHECK_ID.parent);

    expect(truthOf(parent)).toBe(true);
    expect(parent?.trackNumbers).toEqual([2, 1]);
  });

  it('siblings are true within 3 years and skipped at 4 or 5', () => {
    const close = parentSiblings(contextOf(tracksWithYears([2000, 2002])));
    const edge = parentSiblings(contextOf(tracksWithYears([2000, 2005])));

    expect(truthOf(close.find((finding) => finding.checkId === CHECK_ID.siblings))).toBe(true);
    expect(edge.some((finding) => finding.checkId === CHECK_ID.siblings)).toBe(false);
  });
});

describe('generation', () => {
  it('a 1997 song gives no gen z card (boundary)', () => {
    expect(generation(contextOf(tracksWithYears([1997])))).toEqual([]);
  });

  it('a 2005 song is Gen Z and not a Millennial', () => {
    const findings = generation(contextOf(tracksWithYears([2005])));
    const swipeFor = (name: string): Finding | undefined =>
      findings.find(
        (finding) =>
          finding.answer.format === CARD_FORMAT.swipe && finding.slots.generation === name,
      );

    expect(truthOf(swipeFor('Gen Z'))).toBe(true);
    expect(truthOf(swipeFor('Millennial'))).toBe(false);
  });

  it('the single-choice generation card offers all four generations', () => {
    const findings = generation(contextOf(tracksWithYears([1972])));
    const single = findings.find((finding) => finding.answer.format === CARD_FORMAT.single);
    if (single?.answer.format !== CARD_FORMAT.single) {
      throw new Error('expected a single-choice finding');
    }
    const { options, correctId } = single.answer;
    const correct = options.find((option) => option.id === correctId);

    expect(options).toHaveLength(4);
    expect(correct?.label).toBe('Gen X');
  });

  it('songs from before 1946 or after 2012 get no generation card', () => {
    expect(generation(contextOf(tracksWithYears([1940, 2020])))).toEqual([]);
  });
});
