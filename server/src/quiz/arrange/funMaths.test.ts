import { describe, expect, it } from 'vitest';

import { DISTANCE_KIND, DYK_TIER } from '../../consts/arrange.consts';
import { FACT_KEY } from '../../consts/templates.consts';
import { quizTrack } from '../../templates/checks/checks.fixtures';
import type { ArrangeContext, DykCandidate } from '../../types/arrange.types';
import type { Comparison } from '../../types/place.types';
import type { QuizTrack } from '../../types/templates.types';
import { createRng } from '../../utils/random.utils';
import { arrangeContext, comparisonLadder, comparisonOf } from './arrange.fixtures';
import { funMaths } from './funMaths';

const SEEDS = Array.from({ length: 60 }, (_, index) => `maths-${index}`);
const TRIPS = (['walk', 'run', 'drive'] as const).flatMap(comparisonLadder);
const LENGTHS = [200, 200];

function songs(lengths: number[]): QuizTrack[] {
  return lengths.map((durationSec, index) => quizTrack(index + 1, { durationSec }));
}

function factsOf(cardTracks: QuizTrack[], overrides: Partial<ArrangeContext> = {}): DykCandidate[] {
  return funMaths(cardTracks, arrangeContext(overrides));
}

function textOf(found: DykCandidate[], kind: string): string | undefined {
  return found.find((candidate) => candidate.kindKey === kind)?.text;
}

function cardTripOf(lengths: number[], comparison: Comparison): string | undefined {
  return textOf(factsOf(songs(lengths), { comparisons: [comparison] }), DISTANCE_KIND.cardTrip);
}

function playlistTripOf(playlistLengthsSec: number[], comparisons = TRIPS): string | undefined {
  const found = factsOf([], { playlistLengthsSec, comparisons });

  return textOf(found, DISTANCE_KIND.playlistTrip);
}

describe('funMaths card trips', () => {
  it('walks: km and speed of the trip, one song with its exact length', () => {
    const [track] = songs([274]);
    const [item, ...rest] = factsOf([track as QuizTrack], {
      comparisons: [comparisonOf('walk', 280, 'a')],
    });

    expect(rest).toEqual([]);
    expect(item?.text).toBe(
      `place a: 0.4 km at 5 km/h. That takes almost exactly as long as ${track?.label}: 4:34.`,
    );
    expect(item?.tier).toBe(DYK_TIER.maths);
    expect(item?.placeIds).toEqual(['a']);
    expect(item?.sourceUrl).toBe('https://example.org/a');
    expect(item?.touches).toEqual([{ trackNumber: 1, key: FACT_KEY.length }]);
  });

  it('runs at 10 km/h and drives at 100 km/h', () => {
    expect(cardTripOf([1800], comparisonOf('run', 1800, 'b'))).toContain(': 5 km at 10 km/h.');
    expect(cardTripOf([1800], comparisonOf('drive', 1800, 'c'))).toContain(': 50 km at 100 km/h.');
  });

  it('several songs are timed back to back and all their lengths are touched', () => {
    const tracks = songs([200, 200, 200]);
    const found = factsOf(tracks, { comparisons: [comparisonOf('walk', 600, 'd')] });

    expect(textOf(found, DISTANCE_KIND.cardTrip)).toBe(
      'place d: 0.8 km at 5 km/h. That takes almost exactly as long as these 3 songs back to back: 10 minutes.',
    );
    expect(found[0]?.touches).toHaveLength(3);
  });

  it('no trip more than 3% from the unrounded music', () => {
    expect(cardTripOf([1000], comparisonOf('walk', 1031, 'e'))).toBeUndefined();
    expect(cardTripOf([1000], comparisonOf('walk', 1029, 'e'))).toBeDefined();
  });

  it('a card with any unknown length gets no fact for only some of its songs', () => {
    for (const lengths of [[0], [200, 200, 0], [200, 0]]) {
      expect(factsOf(songs(lengths), { comparisons: TRIPS })).toEqual([]);
    }
  });

  it('tries every travel mode, by seed', () => {
    const speeds = SEEDS.map((seed) => {
      const found = factsOf(songs([1800]), { comparisons: TRIPS, rng: createRng(seed) });

      return /at (\d+) km\/h/.exec(textOf(found, DISTANCE_KIND.cardTrip) ?? '')?.[1];
    });

    expect(new Set(speeds)).toEqual(new Set(['5', '10', '100']));
  });
});

describe('funMaths playlist trips', () => {
  it('counts and totals only the songs with a known length, and names no song', () => {
    const found = factsOf([], { playlistLengthsSec: [200, 0, 240], comparisons: TRIPS });

    expect(found[0]?.text).toContain('as long as the 2 songs we know in this playlist: 7 minutes.');
    expect(found[0]?.touches).toEqual([]);
  });

  it('gives nothing when no length is known', () => {
    expect(playlistTripOf([0, 0, 0])).toBeUndefined();
  });

  it('writes long totals as hours and minutes', () => {
    expect(playlistTripOf([3600, 3660])).toContain(': 2 hours 1 minute.');
  });

  it('never picks 5 songs out of the playlist', () => {
    const tracks = songs([240, 240, 240, 240, 240]);
    const texts = factsOf(tracks, { tracks, comparisons: TRIPS }).map((item) => item.text);

    expect(
      texts.filter((text) => /Pick 5|these 5/.test(text) && !/back to back/.test(text)),
    ).toEqual([]);
  });
});

describe('funMaths sound', () => {
  const sound = comparisonOf('sound', 274, 's');

  it('one song is held against the distance sound covers while it plays', () => {
    const [track] = songs([274]);
    const found = factsOf([track as QuizTrack], { comparisons: [sound] });

    expect(textOf(found, DISTANCE_KIND.cardSound)).toBe(
      `While ${track?.label} plays (4:34), sound travels 94 km: almost exactly place s. Why: 274 seconds × 343 m/s.`,
    );
    expect(found[0]?.touches).toEqual([{ trackNumber: 1, key: FACT_KEY.length }]);
  });

  it('two songs get no sound fact', () => {
    expect(factsOf(songs([137, 137]), { comparisons: [sound] })).toEqual([]);
  });
});

describe('funMaths order', () => {
  it('a trip comes first; what follows varies by seed', () => {
    const echoes = [comparisonOf('tower', 1, 't'), comparisonOf('stadium', 0.3, 'w')];
    const comparisons = [...TRIPS, ...echoes];
    const orders = SEEDS.map((seed) => {
      const ctx = { comparisons, playlistLengthsSec: LENGTHS, rng: createRng(seed) };

      return factsOf(songs([200]), ctx).map((item) => item.kindKey);
    });
    const trips: string[] = [DISTANCE_KIND.cardTrip, DISTANCE_KIND.playlistTrip];

    expect(orders.every((kinds) => trips.includes(kinds[0] ?? ''))).toBe(true);
    expect(new Set(orders.map((kinds) => kinds[1])).size).toBeGreaterThan(2);
  });

  it('with no comparisons there is no distance fact at all', () => {
    const tracks = songs([200, 200]);

    expect(factsOf(tracks, { tracks, playlistLengthsSec: LENGTHS })).toEqual([]);
  });
});
