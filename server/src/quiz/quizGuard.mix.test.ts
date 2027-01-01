import { CARD_FORMAT } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { TEMPLATES } from '../config/templates.config';
import { ANCHOR_CHECKS } from '../templates/anchors/anchorChecks';
import { SONG_CHECKS } from '../templates/checks/allChecks';
import { labelTracks } from '../templates/labelTracks';
import { fitsRules, RELAX_LEVELS } from '../templates/pick/pickRules';
import type { Finding, QuizTrack } from '../types/templates.types';
import { createRng } from '../utils/random.utils';
import { buildQuizDetailed } from './buildQuiz';
import { BARE_TRACKS, SMALL_TRACKS, WIDE_TRACKS } from './guard.playlists.fixtures';
import { GUARD_TRACKS } from './guard.fixtures';
import { ANCHORS, CURRENT_YEAR, SEEDS, contextFor } from './quizGuard.helpers';
import { PLAIN_MIX } from '../templates/pick/pick.fixtures';

// Below this the pair rule would pass on too few seeds to mean anything.
const MIN_PAIR_SHARE = 0.5;

function quizFor(tracks: QuizTrack[], seed: string) {
  return buildQuizDetailed(tracks, contextFor(tracks, seed));
}

// The same checks on the same seeded rng as the build, so these are the findings it picked from.
function findingsFor(tracks: QuizTrack[], seed: string): Finding[] {
  const context = {
    tracks: labelTracks(tracks),
    currentYear: CURRENT_YEAR,
    rng: createRng(seed),
    anchors: ANCHORS,
  };

  return [...SONG_CHECKS, ...ANCHOR_CHECKS].flatMap((check) => check(context));
}

function hasStrictPair(findings: Finding[]): boolean {
  const [strict] = RELAX_LEVELS;
  const multis = findings.filter((finding) => finding.answer.format === CARD_FORMAT.multi);

  return multis.some(
    (first) =>
      fitsRules([], first, strict, PLAIN_MIX) &&
      multis.some((other) => fitsRules([first], other, strict, PLAIN_MIX)),
  );
}

describe('quiz guard: format mix', () => {
  it.each([
    ['one-artist', GUARD_TRACKS],
    ['wide-year', WIDE_TRACKS],
    ['small', SMALL_TRACKS],
  ])('%s playlist: two multi cards that fit together both make the quiz', (_name, tracks) => {
    const paired = SEEDS.filter((seed) => hasStrictPair(findingsFor(tracks, seed)));
    const short = paired.filter((seed) => {
      const { arranged } = quizFor(tracks, seed);
      const multis = arranged.filter(({ stored }) => stored.card.format === CARD_FORMAT.multi);

      return multis.length !== TEMPLATES.cardMixes[0].formats.multi;
    });

    expect(paired.length / SEEDS.length).toBeGreaterThanOrEqual(MIN_PAIR_SHARE);
    expect(short).toEqual([]);
  });

  // Measured on main before multi cards were seated first: full on 50/50 (and 200/200) seeds.
  it('a playlist with no keys, years or tempos is not left partial by seating multi cards', () => {
    const partial = SEEDS.filter((seed) => quizFor(BARE_TRACKS, seed).partial);

    expect(partial).toEqual([]);
  });
});
