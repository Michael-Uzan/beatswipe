import { describe, expect, it } from 'vitest';

import { ANCHOR_WORLD } from '@beatswipe/shared';

import { ANCHOR_KIND } from '../../consts/anchor.consts';
import { anchorSchema } from '../../schemas/anchor.schemas';
import { quizTrack } from '../checks/checks.fixtures';
import { ANCHOR_CHECKS } from './anchorChecks';
import { TEST_LAUNCH, TEST_PACE, TEST_ROUND } from './anchors.fixtures';
import { createRng } from '../../utils/random.utils';
import type { Anchor } from '../../types/anchor.types';
import type { Finding, QuizTrack } from '../../types/templates.types';

const TRACKS = [
  quizTrack(1, { durationSec: 150, year: 2006, bpm: 100, artist: 'Taylor Swift' }),
  quizTrack(2, { durationSec: 200, year: 2010, bpm: 110, artist: 'Taylor Swift' }),
  quizTrack(3, { durationSec: 240, year: 2018, bpm: 120, artist: 'Taylor Swift feat. Bob' }),
  quizTrack(4, { durationSec: 300, year: 2024, bpm: 130, artist: 'Taylor Swift' }),
];

function findingsFor(anchor: Anchor, tracks: QuizTrack[]): Finding[] {
  const ctx = { tracks, currentYear: 2026, rng: createRng('range'), anchors: [anchor] };

  return ANCHOR_CHECKS.flatMap((check) => check(ctx));
}

function cardsFor(anchor: Anchor, tracks: QuizTrack[] = TRACKS): number {
  return findingsFor(anchor, tracks).length;
}

function lengths(...seconds: number[]): QuizTrack[] {
  return seconds.map((durationSec, index) => quizTrack(index + 1, { durationSec }));
}

describe('anchor range guard', () => {
  it('an anchor outside the playlist range of that measure makes no card', () => {
    const huge = { ...TEST_ROUND, value: 5280 };
    const early = { ...TEST_LAUNCH, value: 1989 };

    expect(cardsFor(huge)).toBe(0);
    expect(cardsFor(early)).toBe(0);
  });

  it('an anchor inside the range still makes cards', () => {
    expect(cardsFor(TEST_ROUND)).toBeGreaterThan(0);
    expect(cardsFor({ ...TEST_LAUNCH, value: 2012 })).toBeGreaterThan(0);
  });

  it('a range anchor makes cards only when its range overlaps the playlist range', () => {
    const far = { ...TEST_PACE, range: { min: 300, max: 400 } };

    expect(cardsFor(TEST_PACE)).toBeGreaterThan(0);
    expect(cardsFor(far)).toBe(0);
  });

  it('an anchor about the card song artist makes no card', () => {
    const own = { ...TEST_LAUNCH, value: 2012, artist: 'taylor swift' };
    const other = { ...TEST_LAUNCH, value: 2012, artist: 'Queen' };

    expect(cardsFor(own)).toBe(0);
    expect(cardsFor(other)).toBeGreaterThan(0);
  });

  it('the schema accepts an optional artist', () => {
    const base = { ...TEST_ROUND, kind: ANCHOR_KIND.duration, world: ANCHOR_WORLD.legends };

    expect(anchorSchema.safeParse({ ...base, artist: 'Queen' }).success).toBe(true);
    expect(anchorSchema.safeParse({ ...base, artist: '' }).success).toBe(false);
  });

  it('a 3-minute anchor makes no card against 3 songs back to back', () => {
    expect(cardsFor(TEST_ROUND, lengths(100, 90, 110))).toBe(0);
  });

  it('an obvious anchor comparison makes no card', () => {
    const groups = findingsFor(TEST_ROUND, lengths(240, 240, 240)).filter((finding) =>
      /back to back|whole playlist/.test(finding.slots.measure ?? ''),
    );

    expect(groups).toHaveLength(0);
  });

  it('a close anchor comparison still makes a card', () => {
    expect(cardsFor(TEST_ROUND, lengths(150, 235, 260))).toBeGreaterThan(0);
  });
});
