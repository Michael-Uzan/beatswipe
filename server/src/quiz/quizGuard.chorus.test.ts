import { describe, expect, it } from 'vitest';

import { TEMPLATES } from '../config/templates.config';
import { CHECK_ID } from '../consts/templates.consts';
import type { QuizTrack } from '../types/templates.types';
import { buildQuizDetailed } from './buildQuiz';
import { GUARD_TRACKS } from './guard.fixtures';
import { BARE_TRACKS, SMALL_TRACKS, WIDE_TRACKS } from './guard.playlists.fixtures';
import { contextFor, SEEDS } from './quizGuard.helpers';

// The worst case: every chorus opens with its own song's title.
function withTitlesSung(tracks: QuizTrack[]): QuizTrack[] {
  return tracks.map((track) =>
    track.chorus ? { ...track, chorus: [track.title, ...track.chorus.slice(1)] } : track,
  );
}

describe.each([
  ['one-artist', GUARD_TRACKS],
  ['wide-year', WIDE_TRACKS],
  ['small', SMALL_TRACKS],
  ['bare', BARE_TRACKS],
])('quiz guard: %s playlist whose choruses sing their titles', (_name, tracks) => {
  const sung = withTitlesSung(tracks);
  const quizzes = SEEDS.map((seed) => buildQuizDetailed(sung, contextFor(sung, seed)).arranged);

  it('does not ask which song a chorus is from when the chorus says it', () => {
    const asked = quizzes
      .flat()
      .filter(({ finding }) => finding?.checkId === CHECK_ID.whichChorus)
      .map(({ stored }) => stored.card.text);

    expect(asked).toEqual([]);
  });

  it('does not fall short of a full quiz without those cards', () => {
    const short = quizzes.filter((arranged) => arranged.length !== TEMPLATES.cardsPerQuiz);

    expect(short).toEqual([]);
  });
});
