import { describe, expect, it } from 'vitest';

import { PLACES } from '../config/places.config';
import { DISTANCE_KIND } from '../consts/arrange.consts';
import type { ArrangedItem } from '../types/arrange.types';
import type { Comparison } from '../types/place.types';
import type { QuizTrack } from '../types/templates.types';
import { buildQuizDetailed } from './buildQuiz';
import { GUARD_TRACKS } from './guard.fixtures';
import { BARE_TRACKS, SMALL_TRACKS, WIDE_TRACKS } from './guard.playlists.fixtures';
import { COMPARISONS, contextFor } from './quizGuard.helpers';

const SEEDS = Array.from({ length: 200 }, (_, index) => `places-${index}`);
const PLAYLISTS: QuizTrack[][] = [GUARD_TRACKS, WIDE_TRACKS, SMALL_TRACKS, BARE_TRACKS];
const DISTANCE_KINDS: string[] = Object.values(DISTANCE_KIND);
const TRIP_KINDS: string[] = [DISTANCE_KIND.cardTrip, DISTANCE_KIND.playlistTrip];

const BUILT = PLAYLISTS.flatMap((tracks) =>
  SEEDS.map((seed) => {
    const { arranged } = buildQuizDetailed(tracks, contextFor(tracks, seed));

    return { tracks, arranged };
  }),
);

function distancesOf(quiz: ArrangedItem[]) {
  return quiz.flatMap(({ chosen }) =>
    chosen && DISTANCE_KINDS.includes(chosen.kindKey ?? '') ? [chosen] : [],
  );
}

function sum(lengths: number[]): number {
  return lengths.reduce((total, length) => total + length, 0);
}

// The trip a sentence names, when one is within 3% of the music behind it.
function agreeing(text: string, seconds: number): Comparison | undefined {
  return COMPARISONS.find(
    (comparison) =>
      text.startsWith(`${comparison.text}: `) &&
      Math.abs(comparison.seconds - seconds) / seconds <= PLACES.tolerance,
  );
}

describe('quiz guard: distance facts', () => {
  const texts = BUILT.flatMap(({ arranged }) =>
    arranged.flatMap((item) => item.stored.reveal.didYouKnow?.text ?? []),
  );

  it('never shortens seconds to "s"', () => {
    expect(texts.filter((text) => /\d s\b/.test(text))).toEqual([]);
  });

  it('every trip lasts within 3% of the music it names', () => {
    const trips = BUILT.flatMap(({ tracks, arranged }) =>
      distancesOf(arranged)
        .filter((chosen) => TRIP_KINDS.includes(chosen.kindKey ?? ''))
        .map((chosen) => {
          const own = chosen.touches.map((touch) => touch.trackNumber);
          const played =
            own.length > 0 ? tracks.filter((track) => own.includes(track.number)) : tracks;
          const seconds = sum(played.map((track) => track.durationSec));

          return { text: chosen.text, seconds };
        }),
    );

    expect(trips.length).toBeGreaterThan(0);
    expect(trips.filter((trip) => !agreeing(trip.text, trip.seconds))).toEqual([]);
  });

  it('never walks or runs a height, a ship or a plane, or does anything over 2 times but laps', () => {
    const onFoot = texts.filter((text) => /^(Walk|Run) .*km at/.test(text));
    const many = /^(?:Walk|Run) (?:[3-9]|\d\d+) (?!laps of|trips around)/;

    expect(onFoot.length).toBeGreaterThan(0);
    expect(onFoot.filter((text) => /\bheight\b|\bship\b|\bplane\b/.test(text))).toEqual([]);
    expect(onFoot.filter((text) => many.test(text))).toEqual([]);
    expect(texts.filter((text) => /Pick 5 songs/.test(text))).toEqual([]);
  });

  it('no quiz has more than 2 distance facts, two of a sort, or a place twice', () => {
    const broken = BUILT.filter(({ arranged }) => {
      const distances = distancesOf(arranged);
      const kinds = distances.map((chosen) => chosen.kindKey);
      const places = arranged.flatMap((item) => item.chosen?.placeIds ?? []);

      return (
        distances.length > PLACES.maxDistanceFacts ||
        kinds.length !== new Set(kinds).size ||
        places.length !== new Set(places).size
      );
    });

    expect(broken).toEqual([]);
  });

  it.each([DISTANCE_KIND.cardTrip, DISTANCE_KIND.playlistTrip, DISTANCE_KIND.tower])(
    '%s shows up',
    (kind) => {
      const shown = BUILT.some(({ arranged }) =>
        distancesOf(arranged).some((chosen) => chosen.kindKey === kind),
      );

      expect(shown).toBe(true);
    },
  );
});

describe('quiz guard: nothing to compare with', () => {
  it('zero lengths and no places still give 10 cards', () => {
    const tracks = WIDE_TRACKS.map((track) => ({ ...track, durationSec: 0 }));
    const short = SEEDS.slice(0, 50).filter((seed) => {
      const ctx = { ...contextFor(tracks, seed), comparisons: [] };

      return buildQuizDetailed(tracks, ctx).arranged.length !== 10;
    });

    expect(short).toEqual([]);
  });
});
