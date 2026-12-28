import { describe, expect, it } from 'vitest';

import { ANCHOR_CHECK_IDS, CHECK_FACTS } from '../consts/cardFacts.consts';
import { CHECK_ID, FACT_KEY } from '../consts/templates.consts';
import { ANCHOR_CHECKS } from './anchors/anchorChecks';
import { RENDER_ANCHORS, RICH_TRACKS } from './render/render.fixtures';
import { contextOf } from './checks/checks.fixtures';
import type { Finding } from '../types/templates.types';
import { oldestNewest } from './checks/releaseOrderChecks';
import { factsOf, sameFact } from './factsOf';

describe('CHECK_FACTS', () => {
  it('every song check id declares at least one fact', () => {
    const songIds = Object.values(CHECK_ID).filter((id) => !ANCHOR_CHECK_IDS.includes(id));

    for (const checkId of songIds) {
      expect(CHECK_FACTS[checkId].length, checkId).toBeGreaterThan(0);
    }
  });
});

describe('factsOf', () => {
  it('crosses every track with every fact', () => {
    const [oldest] = oldestNewest(contextOf(RICH_TRACKS)).filter(
      (finding) => finding.checkId === CHECK_ID.oldest,
    );
    const finding = { ...oldest, trackNumbers: [1, 2] } as Finding;

    expect(factsOf(finding)).toEqual([
      { trackNumber: 1, key: FACT_KEY.year },
      { trackNumber: 2, key: FACT_KEY.year },
    ]);
  });

  it('an anchor finding on song length declares length', () => {
    const findings = ANCHOR_CHECKS.flatMap((check) =>
      check({ ...contextOf(RICH_TRACKS), anchors: RENDER_ANCHORS }),
    ).filter((finding) => finding.checkId === CHECK_ID.anchorDuration);
    const [first] = findings;

    expect(first?.usedFacts).toContain(FACT_KEY.length);
  });

  it('an anchor finding on a year measure declares year and not length', () => {
    const findings = ANCHOR_CHECKS.flatMap((check) =>
      check({ ...contextOf(RICH_TRACKS), anchors: RENDER_ANCHORS }),
    ).filter((finding) => finding.checkId === CHECK_ID.anchorYear);
    const [first] = findings;

    expect(first).toBeDefined();
    expect(first ? factsOf(first).map((fact) => fact.key) : []).not.toContain(FACT_KEY.length);
    expect(first?.usedFacts).toEqual([FACT_KEY.year]);
  });

  it('sameFact compares track and key', () => {
    const fact = { trackNumber: 1, key: FACT_KEY.year };

    expect(sameFact(fact, { ...fact })).toBe(true);
    expect(sameFact(fact, { ...fact, key: FACT_KEY.tempo })).toBe(false);
    expect(sameFact(fact, { ...fact, trackNumber: 2 })).toBe(false);
  });
});
