import { describe, expect, it } from 'vitest';

import { TEMPLATES } from '../../config/templates.config';
import { DISTANCE_KIND } from '../../consts/arrange.consts';
import { ECHO_MODE, SPACE_ID } from '../../consts/place.consts';
import { FACT_KEY } from '../../consts/templates.consts';
import { quizTrack } from '../../templates/checks/checks.fixtures';
import type { ArrangeContext, DykCandidate } from '../../types/arrange.types';
import type { Comparison } from '../../types/place.types';
import type { QuizTrack, Rng } from '../../types/templates.types';
import { createRng } from '../../utils/random.utils';
import { COMPARISONS } from '../quizGuard.helpers';
import { arrangeContext, comparisonOf } from './arrange.fixtures';
import { echoFacts } from './echoFacts';

const SPEED = TEMPLATES.anchors.soundMetresPerSec;
const SEEDS = Array.from({ length: 60 }, (_, index) => `echo-${index}`);
const BPMS = Array.from({ length: 141 }, (_, index) => 60 + index);

// Always the first or the last option, so both versions of a fact can be asked for.
function rngTaking(end: 'first' | 'last'): Rng {
  const base = createRng('taking');
  const pick = <T>(items: readonly T[]): T => items.at(end === 'first' ? 0 : -1) as T;

  return { ...base, pick };
}

function echo(mode: Comparison['mode'], metres: number, id: string): Comparison {
  return comparisonOf(mode, metres / SPEED, id);
}

function song(overrides: Partial<QuizTrack> = {}): QuizTrack {
  return quizTrack(1, { title: 'Only Time', bpm: 82, durationSec: 200, ...overrides });
}

function factOf(
  comparison: Comparison,
  cardTracks: QuizTrack[],
  overrides: Partial<ArrangeContext> = {},
): DykCandidate | undefined {
  const ctx = arrangeContext({ comparisons: [comparison], rng: rngTaking('first'), ...overrides });

  return echoFacts(cardTracks, ctx)[0];
}

describe('tower and stadium facts', () => {
  const tower = echo('tower', 828, 't');
  const stadium = echo('stadium', 105, 'w');

  it('with a tempo: says how many beats behind, with the sum', () => {
    const found = factOf(tower, [song()]);

    expect(found?.text).toBe(
      'Play "Only Time" (82 BPM) from the top of place t and dancers on the ground are about 3 beats behind. Why: 828 m ÷ 343 m/s = 2.4 seconds, and 2.4 × 82 ÷ 60 ≈ 3 beats.',
    );
    expect(found?.touches).toEqual([{ trackNumber: 1, key: FACT_KEY.tempo }]);
    expect(found?.kindKey).toBe(DISTANCE_KIND.tower);
    expect(factOf(stadium, [song()])?.text).toBe(
      'Play "Only Time" (82 BPM) on stage at place w and fans at the far end are about half a beat behind. Why: 105 m ÷ 343 m/s = 0.3 seconds, and 0.3 × 82 ÷ 60 ≈ half a beat.',
    );
  });

  it('when the song ends: names the song, touches nothing', () => {
    const ctx = { rng: rngTaking('last') };

    expect(factOf(tower, [song()], ctx)?.text).toBe(
      'When "Only Time" ends at the top of place t, people on the ground keep dancing for 2.4 more seconds. Why: the last note needs 828 m ÷ 343 m/s to get down.',
    );
    expect(factOf(stadium, [song()], ctx)?.text).toBe(
      'When "Only Time" ends on stage at place w, fans at the far end hear it for 0.3 more seconds. Why: the last note needs 105 m ÷ 343 m/s to cross the pitch.',
    );
    expect(factOf(tower, [song()], ctx)?.touches).toEqual([]);
  });

  it('a song with no tempo only gets the ending version, and 1 second is singular', () => {
    expect(factOf(echo('tower', 330, 't'), [song({ bpm: null })])?.text).toContain(
      'keep dancing for 1 more second. Why:',
    );
  });

  it('a card with no song gets no tower or stadium fact', () => {
    expect(factOf(tower, [])).toBeUndefined();
  });

  it("picks the song and the version by seed, only from the card's songs", () => {
    const cardTracks = [song(), quizTrack(2, { bpm: 120 })];
    const texts = SEEDS.map(
      (seed) => factOf(tower, cardTracks, { rng: createRng(seed) })?.text ?? '',
    );
    const starts = texts.map((text) => /^(Play|When) "[^"]+"/.exec(text)?.[0]);

    expect(new Set(starts)).toEqual(
      new Set(['Play "Only Time"', 'When "Only Time"', 'Play "Song 2"', 'When "Song 2"']),
    );
  });

  it.each([
    [96, 60, 'a quarter of a beat'],
    [96, 100, 'half a beat'],
    [105, 150, 'three quarters of a beat'],
    [330, 60, '1 beat'],
    [330, 90, '1½ beats'],
    [828, 82, '3 beats'],
    [828, 78, '3 beats'],
    [632, 76, '2 beats'],
  ])('%s m at %s BPM is %s behind', (metres, bpm, beats) => {
    expect(factOf(echo('tower', metres, 't'), [song({ bpm })])?.text).toContain(
      `are about ${beats} behind.`,
    );
  });
});

const WORDS: Record<string, number> = {
  'a quarter of a beat': 0.25,
  'half a beat': 0.5,
  'three quarters of a beat': 0.75,
};

function beatsValue(text: string): number {
  return WORDS[text] ?? Number.parseInt(text, 10) + (text.includes('½') ? 0.5 : 0);
}

// Redoes the sum the sentence shows, from nothing but the sentence.
function sumHolds(text: string): boolean {
  const parts =
    /about (.+) behind\. Why: ([\d,.]+) m ÷ 343 m\/s = ([\d.]+) seconds?, and ([\d.]+) × (\d+) ÷ 60 ≈ (.+)\.$/.exec(
      text,
    );
  if (!parts) {
    return false;
  }
  const [, said, metres, seconds, again, bpm, result] = parts;
  const exact = (Number(again) * Number(bpm)) / 60;
  const coarse = exact < 2 ? 0.5 : 1;
  const step = exact < 1 ? 0.25 : coarse;
  const shownMetres = Number(metres?.replaceAll(',', ''));

  return (
    (shownMetres / SPEED).toFixed(1) === Number(seconds).toFixed(1) &&
    seconds === again &&
    said === result &&
    Math.abs(beatsValue(result ?? '') - exact) <= step / 2 + 1e-9
  );
}

describe('the shown sum', () => {
  const places = COMPARISONS.filter(
    ({ mode }) => mode === ECHO_MODE.tower || mode === ECHO_MODE.stadium,
  );

  it('is right for every tower and stadium at 60 to 200 BPM', () => {
    const texts = places.flatMap((place) =>
      BPMS.map((bpm) => factOf(place, [song({ bpm })])?.text ?? ''),
    );

    expect(places.length).toBeGreaterThan(10);
    expect(texts.filter((text) => !sumHolds(text))).toEqual([]);
  });
});

describe('Moon fact', () => {
  const moon = echo('space', 384_400_000, SPACE_ID.moon);

  it('counts plays of the known songs and shows why', () => {
    const found = factOf(moon, [], { playlistLengthsSec: [3600, 3660] });

    expect(found?.text).toBe(
      'If space had air, this playlist would play about 150 times before its first note, played on the Moon, reached Earth. Why: 384,400 km ÷ 343 m/s ≈ 13 days, and the playlist runs 2 hours 1 minute.',
    );
    expect(found?.touches).toEqual([]);
  });

  it('says nothing when no length is known', () => {
    expect(factOf(moon, [], { playlistLengthsSec: [0, 0] })).toBeUndefined();
  });
});

describe('space station fact', () => {
  const station = echo('space', 402_336, SPACE_ID.iss);

  it('counts plays of a card song, to the nearest half', () => {
    const found = factOf(station, [song({ durationSec: 214 })]);

    expect(found?.text).toBe(
      'If space had air, "Only Time" would play about 5½ times before its first note, played on the International Space Station, reached the ground. Why: 402 km ÷ 343 m/s ≈ 20 minutes, and the song runs 3:34.',
    );
    expect(found?.touches).toEqual([{ trackNumber: 1, key: FACT_KEY.length }]);
  });

  it('needs a known length and at least 2 plays', () => {
    expect(factOf(station, [song({ durationSec: 0 })])).toBeUndefined();
    expect(factOf(station, [song({ durationSec: 700 })])).toBeUndefined();
    expect(factOf(station, [])).toBeUndefined();
    expect(factOf(station, [song({ durationSec: 600 })])?.text).toContain('about 2 times');
  });
});
