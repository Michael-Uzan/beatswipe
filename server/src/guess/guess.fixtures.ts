import type { PreparedGuess } from '../types/guess.types';
import type { QuizTrack } from '../types/templates.types';
import { buildGuessCard } from './buildGuessCard';
import { fakeGuessTrack } from './fakeGuessDeps';

export function preparedGuess(track: QuizTrack, allTracks: QuizTrack[]): PreparedGuess {
  const song = {
    isrc: track.isrc,
    version: 1,
    clips: [],
    album: null,
    albumPending: false,
    imageUrl: null,
    coverCount: null,
    factsDone: true,
    savedAt: new Date(0),
  };
  const record = fakeGuessTrack({ isrc: track.isrc });

  return buildGuessCard({ track, record, song, viewCount: null, allTracks });
}
