import type { PlayHistory, QuizTrack, Rng } from '../types/templates.types';
import { normalizeForCompare } from '../utils/text.utils';
import { guessFingerprintOf } from './buildGuessCard';
import { displayTitle, isGuessable } from './guessTitle.utils';

function titleKey(track: QuizTrack): string {
  return normalizeForCompare(displayTitle(track.title));
}

// A title two songs share has no single right answer.
function hasOwnTitle(track: QuizTrack, tracks: QuizTrack[]): boolean {
  const key = titleKey(track);

  return tracks.filter((other) => titleKey(other) === key).length === 1;
}

// How many quizzes back the song was last guessed; never guessed counts as the longest ago.
function quizzesSinceGuessed(track: QuizTrack, history: PlayHistory): number {
  const fingerprint = guessFingerprintOf(track.isrc);
  const index = history.recent.findIndex((quiz) => quiz.fingerprints.includes(fingerprint));

  return index === -1 ? history.recent.length : index;
}

// Every song that can be asked, in the order to try them.
export function pickGuessTracks(tracks: QuizTrack[], history: PlayHistory, rng: Rng): QuizTrack[] {
  const guessable = tracks.filter(
    (track) => isGuessable(track.title) && hasOwnTitle(track, tracks),
  );

  return rng
    .shuffle(guessable)
    .sort(
      (first, second) => quizzesSinceGuessed(second, history) - quizzesSinceGuessed(first, history),
    );
}
