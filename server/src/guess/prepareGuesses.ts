import { GUESS } from '../config/guess.config';
import type { GuessDeps, PreparedGuess, PrepareGuessesInput } from '../types/guess.types';
import { createRng } from '../utils/random.utils';
import { buildGuessCard } from './buildGuessCard';
import { pickGuessTracks } from './pickGuessTracks';
import { prepareGuessSong } from './prepareGuessSong';

function guessesWanted(songCount: number): number {
  const { full, small, fullFromTracks } = GUESS.songsPerQuiz;

  return songCount >= fullFromTracks ? full : small;
}

// One song after another: the next is only downloaded when it is needed.
export async function prepareGuesses(
  input: PrepareGuessesInput,
  deps: GuessDeps,
): Promise<PreparedGuess[]> {
  const { tracks, views, history, seed } = input;
  const records = new Map(input.records.map((record) => [record.isrc, record]));
  const rng = createRng(`${seed}-guess`);
  const candidates = pickGuessTracks(tracks, history, rng).slice(0, GUESS.maxSongsTried);
  const wanted = guessesWanted(tracks.length);
  const guesses: PreparedGuess[] = [];
  for (const track of candidates) {
    if (guesses.length === wanted) {
      break;
    }
    const record = records.get(track.isrc);
    const song = record ? await prepareGuessSong(record, deps) : null;
    if (record && song) {
      const viewCount = views.get(track.isrc) ?? null;
      guesses.push(buildGuessCard({ track, record, song, viewCount, allTracks: tracks }));
    }
  }

  return guesses;
}
