import { describe, expect, it } from 'vitest';

import { guessFakesFor, playlistTrack } from '../quiz/generateQuiz.fixtures';
import { toQuizTrack } from '../templates/toQuizTrack';
import type { TrackRecord } from '../types/store.types';
import { createRng } from '../utils/random.utils';
import { pickGuessTracks } from './pickGuessTracks';
import { prepareGuesses } from './prepareGuesses';

const SEED = 'seed';
const NO_HISTORY = { recent: [] };

function quizSongs(count: number) {
  const records = Array.from({ length: count }, (_, index) => playlistTrack(index + 1));
  const tracks = records.map((record, index) => toQuizTrack(record, index + 1));
  const input = {
    tracks,
    records,
    views: new Map<string, number>(),
    history: NO_HISTORY,
    seed: SEED,
  };

  return input;
}

function triedOrder(count: number) {
  return pickGuessTracks(quizSongs(count).tracks, NO_HISTORY, createRng(`${SEED}-guess`));
}

function without(records: TrackRecord[], isrc: string): TrackRecord[] {
  return records.filter((record) => record.isrc !== isrc);
}

describe('prepareGuesses', () => {
  it('asks one song of 11 and three of 12, not more', async () => {
    const small = quizSongs(11);
    const full = quizSongs(12);

    await expect(prepareGuesses(small, guessFakesFor(small.records).deps)).resolves.toHaveLength(1);
    await expect(prepareGuesses(full, guessFakesFor(full.records).deps)).resolves.toHaveLength(3);
  });

  it('uses the next song when the first one is unusable', async () => {
    const input = quizSongs(11);
    const [first, second] = triedOrder(11);
    const fakes = guessFakesFor(without(input.records, first?.isrc ?? ''));
    const guesses = await prepareGuesses(input, fakes.deps);

    expect(guesses.map((guess) => guess.track.isrc)).toEqual([second?.isrc]);
  });

  it('gives up after 5 unusable songs instead of downloading the whole playlist', async () => {
    const input = quizSongs(20);
    const fakes = guessFakesFor([]);

    await expect(prepareGuesses(input, fakes.deps)).resolves.toEqual([]);
    expect(fakes.deezer.mediaIds).toHaveLength(5);
  });

  it('counts usable songs toward the 5 tries', async () => {
    const input = quizSongs(12);
    const usable = triedOrder(12)[4]?.isrc;
    const fakes = guessFakesFor(input.records.filter((record) => record.isrc === usable));

    await expect(prepareGuesses(input, fakes.deps)).resolves.toHaveLength(1);
    expect(fakes.deezer.mediaIds).toHaveLength(5);
  });

  it("shows the playlist video's views on the reveal of the matching song", async () => {
    const input = quizSongs(11);
    const [first] = triedOrder(11);
    const views = new Map([[first?.isrc ?? '', 25_000_000]]);
    const fakes = guessFakesFor(input.records);
    const [guess] = await prepareGuesses({ ...input, views }, fakes.deps);

    expect(guess?.stored.reveal.song?.impact?.text).toContain('25 million');
  });
});
