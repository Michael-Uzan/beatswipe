import { ANCHOR_WORLD } from '@beatswipe/shared';

import { ANCHOR_KIND, ANCHOR_STATUS } from '../../consts/anchor.consts';
import type { Anchor } from '../../types/anchor.types';

const SOURCES = [{ url: 'https://example.org/test-anchor', checkedAt: '2026-12-27' }];

function testAnchor(fields: Pick<Anchor, 'id' | 'world' | 'kind'> & Partial<Anchor>): Anchor {
  const anchor: Anchor = {
    status: ANCHOR_STATUS.approved,
    value: null,
    range: null,
    unit: '',
    subject: `the ${fields.id}`,
    fact: `Invented fact about ${fields.id}.`,
    didYouKnow: `Invented music fact about ${fields.id}.`,
    sources: SOURCES,
    ...fields,
  };

  return anchor;
}

// Invented ids and values close to real ones: tests never depend on the reviewed library.
export const TEST_ROUND = testAnchor({
  id: 'testRound',
  world: ANCHOR_WORLD.screenSport,
  kind: ANCHOR_KIND.duration,
  value: 180,
  unit: 'seconds',
});
export const TEST_LAUNCH = testAnchor({
  id: 'testLaunch',
  world: ANCHOR_WORLD.screenSport,
  kind: ANCHOR_KIND.year,
  value: 1981,
});
export const TEST_BAND = testAnchor({
  id: 'testBand',
  world: ANCHOR_WORLD.legends,
  kind: ANCHOR_KIND.span,
  value: 10,
  unit: 'years',
});
export const TEST_PACE = testAnchor({
  id: 'testPace',
  world: ANCHOR_WORLD.science,
  kind: ANCHOR_KIND.rate,
  range: { min: 100, max: 120 },
  unit: 'per minute',
});
export const TEST_STRINGS = testAnchor({
  id: 'testStrings',
  world: ANCHOR_WORLD.instruments,
  kind: ANCHOR_KIND.count,
  value: 6,
  unit: 'strings',
});
export const TEST_RACE = testAnchor({
  id: 'testRace',
  world: ANCHOR_WORLD.screenSport,
  kind: ANCHOR_KIND.distance,
  value: 42195,
  unit: 'metres',
});
// Not in TEST_ANCHORS: a value-rate anchor, so "faster/slower than" wording gets exercised.
export const TEST_MARCH = testAnchor({
  id: 'testMarch',
  world: ANCHOR_WORLD.science,
  kind: ANCHOR_KIND.rate,
  value: 120,
  unit: 'beats per minute',
});
export const TEST_SILENCE = testAnchor({
  id: 'testSilence',
  world: ANCHOR_WORLD.science,
  kind: ANCHOR_KIND.fact,
  truth: true,
});

export const TEST_ANCHORS: Anchor[] = [
  TEST_ROUND,
  TEST_LAUNCH,
  TEST_BAND,
  TEST_PACE,
  TEST_STRINGS,
  TEST_RACE,
  TEST_SILENCE,
];
