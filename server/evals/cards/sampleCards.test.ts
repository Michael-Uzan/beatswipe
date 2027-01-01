import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { buildQuizDetailed } from '../../src/quiz/buildQuiz';
import { SOURCE_STATUS } from '../../src/consts/enrich.consts';
import { hurtRecord } from '../../src/enrich/enrichTrack.fixtures';
import type { TrackEnrichment } from '../../src/types/enrich.types';
import type { TrackRecord } from '../../src/types/store.types';
import { quizTrack } from '../../src/templates/checks/checks.fixtures';
import { CARDS_EVAL } from './cards.config';
import type { EnrichedFixture } from './cards.types';
import { formatQuiz } from './formatQuiz';
import { lyricsIn } from './lyricsIn';
import { quizPlaylistsOf } from './quizPlaylistsOf';

const TRACKS = Array.from({ length: 12 }, (_, index) =>
  quizTrack(index + 1, {
    year: 1970 + index * 4,
    durationSec: 150 + index * 15,
    rank: 100_000 * (index + 1),
  }),
);

// The file is the old shape until the next re-record.
function isRecordedShape(): boolean {
  return (
    existsSync(CARDS_EVAL.fixtureFile) &&
    readFileSync(CARDS_EVAL.fixtureFile, 'utf8').includes('"records"')
  );
}

describe('lyricsIn', () => {
  const record = (overrides: Partial<TrackRecord> = {}): TrackRecord => ({
    ...hurtRecord(),
    ...overrides,
  });
  const lyrics = { status: SOURCE_STATUS.found, at: new Date(), data: { lrclibId: 1 } };

  it('the recorded fixture holds no lyrics', () => {
    const clean: EnrichedFixture = { playlists: [{ playlistId: 'pl', records: [record()] }] };
    const leaky: EnrichedFixture = {
      playlists: [
        { playlistId: 'pl', records: [record({ enrichment: { lyrics } as TrackEnrichment })] },
      ],
    };

    expect(lyricsIn(clean)).toEqual([]);
    expect(lyricsIn(leaky)).toEqual([hurtRecord().isrc]);
  });

  it.skipIf(!isRecordedShape())('the real fixture file holds no lyrics', () => {
    const fixture = JSON.parse(readFileSync(CARDS_EVAL.fixtureFile, 'utf8')) as EnrichedFixture;

    expect(lyricsIn(fixture)).toEqual([]);
  });
});

describe('quizPlaylistsOf', () => {
  it('numbers the records of each playlist in quiz order', () => {
    const second = { ...hurtRecord(), isrc: 'SECOND' };
    const raw = { playlists: [{ playlistId: 'pl', records: [hurtRecord(), second] }] };
    const [playlist] = quizPlaylistsOf(raw);

    expect(playlist?.map((track) => [track.number, track.isrc])).toEqual([
      [1, hurtRecord().isrc],
      [2, 'SECOND'],
    ]);
  });

  it('an old-shape fixture says to record again, never crashes', () => {
    const old = { playlists: [{ playlistId: 'pl', tracks: [] }] };

    expect(() => quizPlaylistsOf(old)).toThrow(CARDS_EVAL.recordCommand);
  });
});

describe('formatQuiz', () => {
  const quiz = buildQuizDetailed(TRACKS, {
    currentYear: 2026,
    seed: 'sample-1',
    anchors: [],
    history: { recent: [] },
    comparisons: [],
    playlistLengthsSec: [],
    guesses: [],
  });
  const lines = formatQuiz(quiz, [], 'Quiz 1').split('\n');

  it('sample output shows answer and did-you-know for every card', () => {
    const cards = quiz.arranged.length;

    expect(cards).toBeGreaterThan(0);
    expect(lines.filter((line) => line.startsWith('Answer: '))).toHaveLength(cards);
    expect(lines.filter((line) => line.startsWith('Did you know'))).toHaveLength(cards);
  });

  it('sample output shows the explanation for every card', () => {
    const explained = lines.filter((line) => /^Explanation: \S/.test(line));

    expect(explained).toHaveLength(quiz.arranged.length);
  });

  it('numbers each card and prints the rendered question', () => {
    const first = quiz.arranged[0]?.stored.card.text ?? '';

    expect(lines).toContain('1. ' + first);
  });
});
