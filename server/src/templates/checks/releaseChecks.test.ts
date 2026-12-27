import { describe, expect, it } from 'vitest';

import { TOPIC } from '@beatswipe/shared';

import { FACT_KEY } from '../../consts/templates.consts';
import type { Check } from '../../types/templates.types';
import { contextOf, tracksWithYears } from './checks.fixtures';
import { ageAnchorLegal, generation, parentSiblings } from './releaseAgeChecks';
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
});
