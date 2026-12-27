import { createRng } from '../../utils/random.utils';
import type { CheckContext, QuizTrack } from '../../types/templates.types';

export const TEST_YEAR = 2026;

export function quizTrack(number: number, overrides: Partial<QuizTrack> = {}): QuizTrack {
  const track: QuizTrack = {
    number,
    label: `"${overrides.title ?? `Song ${number}`}"`,
    isrc: `ISRC${number}`,
    artist: `Artist ${number}`,
    title: `Song ${number}`,
    album: `Album ${number}`,
    durationSec: 200,
    rank: 500_000,
    year: null,
    bpm: null,
    key: null,
    writers: null,
    producers: null,
    isCover: null,
    basedOn: null,
    chorus: null,
    wiki: null,
    ...overrides,
  };

  return track;
}

export function tracksWithYears(years: (number | null)[]): QuizTrack[] {
  return years.map((year, index) => quizTrack(index + 1, { year }));
}

export function contextOf(tracks: QuizTrack[], seed = 'test-seed'): CheckContext {
  const context: CheckContext = {
    tracks,
    currentYear: TEST_YEAR,
    rng: createRng(seed),
    anchors: [],
  };

  return context;
}
