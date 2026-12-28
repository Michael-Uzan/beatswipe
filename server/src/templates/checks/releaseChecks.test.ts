import { describe, expect, it } from 'vitest';

import { TOPIC } from '@beatswipe/shared';

import { FACT_KEY } from '../../consts/templates.consts';
import { createRng } from '../../utils/random.utils';
import { renderCard } from '../render/renderCard';
import type { Check } from '../../types/templates.types';
import { contextOf, quizTrack, tracksWithYears, TEST_YEAR } from './checks.fixtures';
import { parentSiblings } from './ageGapChecks';
import { ageAnchorLegal, generation } from './releaseAgeChecks';
import { decadeSong, oldestNewest, orderOfThree, tenYearsLater } from './releaseOrderChecks';

const RELEASE_CHECKS: Check[] = [
  oldestNewest,
  orderOfThree,
  tenYearsLater,
  decadeSong,
  ageAnchorLegal,
  parentSiblings,
  generation,
];
const YEARS = [1962, 1975, 1979, 1988, 1993, 2001, 2004, 2009, 2015, 2021, null];

function explainAge(age: number): string {
  const tracks = [quizTrack(1, { year: TEST_YEAR - age })];
  const [finding] = ageAnchorLegal(contextOf(tracks));
  if (!finding) {
    throw new Error('no age card');
  }

  return renderCard(finding, 'c', { tracks, rng: createRng('s'), anchors: [] }).reveal.explanation;
}

describe('release history checks', () => {
  it('every finding is a release-history song card built on known years', () => {
    const context = contextOf(tracksWithYears(YEARS));
    const findings = RELEASE_CHECKS.flatMap((check) => check(context));

    expect(findings.length).toBeGreaterThan(0);
    for (const finding of findings) {
      expect(finding.topic).toBe(TOPIC.releaseHistory);
      expect(finding.usedFacts).toEqual([FACT_KEY.year]);
      expect(finding.trackIsrcs).toHaveLength(finding.trackNumbers.length);
      expect(finding.trackNumbers).not.toContain(YEARS.length);
      expect(finding.anchorId).toBeNull();
    }
  });

  it('the same seed gives the same findings', () => {
    const run = (): unknown =>
      RELEASE_CHECKS.map((check) => check(contextOf(tracksWithYears(YEARS), 'same')));

    expect(run()).toEqual(run());
  });

  it('one year is singular', () => {
    expect(explainAge(1)).toContain('about 1 year old');
    expect(explainAge(7)).toContain('about 7 years old');
  });

  it('a song from this year came out this year', () => {
    const explanation = explainAge(0);

    expect(explanation).toContain('came out this year');
    expect(explanation).not.toContain('0 years');
  });
});
