import { CARD_FORMAT } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { TEMPLATES } from '../../src/config/templates.config';
import { buildQuizDetailed } from '../../src/quiz/buildQuiz';
import { contextFor } from '../../src/quiz/quizGuard.helpers';
import { INVENTED_CHORUSES } from '../../src/templates/checks/chorus.fixtures';
import type { QuizTrack } from '../../src/types/templates.types';
import { readJson } from '../import/replayImport';
import { CARDS_EVAL } from './cards.config';
import { quizPlaylistsOf } from './quizPlaylistsOf';

const SEEDS = Array.from({ length: 60 }, (_, index) => `s${index}`);

// Recorded songs with invented choruses: the fixture holds no lyrics.
const PLAYLISTS = quizPlaylistsOf(await readJson<unknown>(CARDS_EVAL.fixtureFile)).map((tracks) =>
  tracks.map((track, index) => ({
    ...track,
    chorus: Object.values(INVENTED_CHORUSES)[index] ?? null,
  })),
);

// Card count, multi cards, and how much of the 5/3/2 mix is met.
function scoreOf(tracks: QuizTrack[], seed: string): number[] {
  const { arranged } = buildQuizDetailed(tracks, contextFor(tracks, seed));
  const formats = arranged.map(({ stored }) => stored.card.format);
  const templateFormats = [CARD_FORMAT.swipe, CARD_FORMAT.single, CARD_FORMAT.multi];
  const met = templateFormats.map((format) =>
    Math.min(
      TEMPLATES.cardMixes[0].formats[format],
      formats.filter((one) => one === format).length,
    ),
  );
  const multis = formats.filter((one) => one === CARD_FORMAT.multi).length;

  return [formats.length, multis, met.reduce((sum, count) => sum + count, 0)];
}

function scoreUnseated(tracks: QuizTrack[], seed: string): number[] {
  const kinds = TEMPLATES.seatFirstChecks.splice(0);
  try {
    return scoreOf(tracks, seed);
  } finally {
    TEMPLATES.seatFirstChecks.push(...kinds);
  }
}

describe('seating the missing-word card', () => {
  it.each([2, 5, 6])('never costs recorded playlist %i a card or its mix', (index) => {
    const tracks = PLAYLISTS[index] ?? [];
    const worse = SEEDS.filter((seed) => {
      const unseated = scoreUnseated(tracks, seed);

      return scoreOf(tracks, seed).some((score, at) => score < (unseated[at] ?? 0));
    });

    expect(tracks.length).toBeGreaterThan(0);
    expect(worse).toEqual([]);
  });
});
