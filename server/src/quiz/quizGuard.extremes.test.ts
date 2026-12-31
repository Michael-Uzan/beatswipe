import { CARD_FORMAT } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { CHECK_ID, FACT_KEY } from '../consts/templates.consts';
import type { ArrangedItem } from '../types/arrange.types';
import type { QuizTrack } from '../types/templates.types';
import { buildQuizDetailed } from './buildQuiz';
import { GUARD_TRACKS } from './guard.fixtures';
import { BARE_TRACKS, SMALL_TRACKS, WIDE_TRACKS } from './guard.playlists.fixtures';
import { contextFor } from './quizGuard.helpers';

const SEEDS = Array.from({ length: 200 }, (_, index) => `extreme-${index}`);

// The song a false longest/shortest reveal names, if the card is one.
function namedWinner(item: ArrangedItem, tracks: QuizTrack[]): number | null {
  const { checkId, answer } = item.finding ?? {};
  const isLength = checkId === CHECK_ID.longest || checkId === CHECK_ID.shortest;
  if (!isLength || answer?.format !== CARD_FORMAT.swipe || answer.truth) {
    return null;
  }
  const sorted = [...tracks].sort((a, b) => b.durationSec - a.durationSec);
  const winner = checkId === CHECK_ID.longest ? sorted[0] : sorted.at(-1);

  return winner?.number ?? null;
}

function usesLength(item: ArrangedItem, trackNumber: number): boolean {
  return [...item.facts, ...(item.chosen?.touches ?? [])].some(
    (fact) => fact.key === FACT_KEY.length && fact.trackNumber === trackNumber,
  );
}

describe('quiz guard: longest and shortest reveals', () => {
  it.each([
    ['one-artist', GUARD_TRACKS],
    ['wide-year', WIDE_TRACKS],
    ['small', SMALL_TRACKS],
    ['bare', BARE_TRACKS],
  ])('%s playlist: no other card uses the length of a song a reveal names', (_name, tracks) => {
    let reveals = 0;
    const spoiled = SEEDS.filter((seed) => {
      const { arranged } = buildQuizDetailed(tracks, contextFor(tracks, seed));

      return arranged.some((item) => {
        const winner = namedWinner(item, tracks);
        reveals += winner === null ? 0 : 1;

        return (
          winner !== null && arranged.some((other) => other !== item && usesLength(other, winner))
        );
      });
    });

    expect(reveals).toBeGreaterThan(0);
    expect(spoiled).toEqual([]);
  });
});
