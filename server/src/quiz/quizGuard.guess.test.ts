import { CARD_FORMAT } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { CHECK_ID } from '../consts/templates.consts';
import { preparedGuess } from '../guess/guess.fixtures';
import { displayTitle } from '../guess/guessTitle.utils';
import { mentionsSong } from '../guess/mentionsSong.utils';
import type { ArrangedItem } from '../types/arrange.types';
import type { BuildQuizContext } from '../types/quiz.types';
import type { CheckId, QuizTrack } from '../types/templates.types';
import { hashKey } from '../utils/hash.utils';
import { buildQuiz, buildQuizDetailed } from './buildQuiz';
import { GUARD_TRACKS } from './guard.fixtures';
import { BARE_TRACKS, SMALL_TRACKS, WIDE_TRACKS } from './guard.playlists.fixtures';
import { contextFor, SEEDS } from './quizGuard.helpers';

// The guard quizzes as they were before guess cards existed, with later wording changes.
const PLAIN_HASH = '67c290dd890ec215442ff9d0a5fac725';

const EXTREMES: Partial<Record<CheckId, (track: QuizTrack) => number>> = {
  [CHECK_ID.oldest]: (track) => -(track.year ?? Number.NaN),
  [CHECK_ID.newest]: (track) => track.year ?? Number.NaN,
  [CHECK_ID.longest]: (track) => track.durationSec,
  [CHECK_ID.shortest]: (track) => -track.durationSec,
};

function guessContext(tracks: QuizTrack[], seed: string, titles: string[]): BuildQuizContext {
  const guesses = tracks
    .filter((track) => titles.includes(track.title))
    .map((track) => preparedGuess(track, tracks));

  return { ...contextFor(tracks, seed), guesses };
}

function shownTexts({ stored }: ArrangedItem): string[] {
  const { card, reveal } = stored;
  const options = (card.options ?? []).map((option) => option.label);

  return [card.text, ...options, reveal.explanation, reveal.didYouKnow?.text ?? ''];
}

function leaks(arranged: ArrangedItem[], titles: string[]): string[] {
  return arranged
    .filter(({ stored }) => stored.card.format !== CARD_FORMAT.guess)
    .flatMap(shownTexts)
    .filter((text) => titles.some((title) => mentionsSong(text, displayTitle(title))));
}

// An extreme card is right only if it holds over every song, hidden ones included.
function isWrongExtreme({ finding }: ArrangedItem, tracks: QuizTrack[]): boolean {
  const valueOf = finding ? EXTREMES[finding.checkId] : undefined;
  if (!finding || !valueOf) {
    return false;
  }
  const best = Math.max(...tracks.map(valueOf));
  const winners = tracks.filter((track) => valueOf(track) === best).map((track) => track.number);
  const { answer } = finding;
  if (answer.format === CARD_FORMAT.swipe) {
    return winners.includes(finding.trackNumbers[0] ?? 0) !== answer.truth;
  }
  if (answer.format !== CARD_FORMAT.single) {
    return true;
  }
  const correct = answer.options.find((option) => option.id === answer.correctId)?.label ?? '';

  return !tracks.some(
    (track) => winners.includes(track.number) && mentionsSong(correct, track.title),
  );
}

describe('quiz guard: no guess songs', () => {
  it('changes nothing about a quiz when no song could be prepared', () => {
    const quizzes = SEEDS.map((seed) => buildQuiz(GUARD_TRACKS, contextFor(GUARD_TRACKS, seed)));

    expect(hashKey(JSON.stringify(quizzes))).toBe(PLAIN_HASH);
  });
});

describe.each([
  ['one-artist', GUARD_TRACKS, ['Love Story', 'Shake It Off']],
  ['wide-year', WIDE_TRACKS, ['Copper Kettle Waltz', 'Midnight Ferry']],
  ['one-artist, three', GUARD_TRACKS, ['Love Story', 'Shake It Off', 'Fifteen']],
  ['wide-year, three', WIDE_TRACKS, ['Copper Kettle Waltz', 'Midnight Ferry', 'Slow Comet']],
])('quiz guard: %s playlist with guess songs', (_name, tracks, titles) => {
  const quizzes = SEEDS.map((seed) =>
    buildQuizDetailed(tracks, guessContext(tracks, seed, titles)),
  );

  it('does not drop a card or a guess song', () => {
    const counts = quizzes.map(({ arranged, partial }) => {
      const guesses = arranged.filter(({ stored }) => stored.card.format === CARD_FORMAT.guess);

      return `${arranged.length} cards, ${guesses.length} guess, partial ${String(partial)}`;
    });

    expect(new Set(counts)).toEqual(new Set([`10 cards, ${titles.length} guess, partial false`]));
  });

  it('does not name a hidden song on any other card', () => {
    expect(quizzes.flatMap(({ arranged }) => leaks(arranged, titles))).toEqual([]);
  });

  it('does not forget the hidden songs when it names an oldest or longest', () => {
    const extremes = quizzes
      .flatMap(({ arranged }) => arranged)
      .filter(({ finding }) => finding && EXTREMES[finding.checkId]);

    expect(extremes.length).toBeGreaterThan(0);
    expect(extremes.filter((item) => isWrongExtreme(item, tracks))).toEqual([]);
  });
});

describe('quiz guard: thin playlists with guess songs', () => {
  it.each([
    ['one-artist small', GUARD_TRACKS.slice(0, 10), ['Love Story', 'Fifteen']],
    ['missing data', BARE_TRACKS, ['Gravel Road Queen', 'Midnight Ferry']],
    ['smallest', SMALL_TRACKS, ['Copper Kettle Waltz', 'Gravel Road Queen']],
  ])('%s: never fewer cards than without them', (_name, tracks, titles) => {
    const shorter = SEEDS.filter((seed) => {
      const plain = buildQuiz(tracks, contextFor(tracks, seed)).cards.length;
      const mixed = buildQuiz(tracks, guessContext(tracks, seed, titles)).cards.length;

      return mixed < plain;
    });

    expect(shorter).toEqual([]);
  });

  it.each([
    ['drops a guess card rather than serve a short quiz', WIDE_TRACKS.slice(0, 2), 10],
    ['keeps a guess card when no attempt fills the quiz', GUARD_TRACKS.slice(0, 3), 9],
  ])('%s', (_name, tracks, size) => {
    const titles = tracks.slice(0, 2).map((track) => track.title);
    const { cards, partial } = buildQuiz(tracks, guessContext(tracks, 'thin', titles));
    const guesses = cards.filter(({ card }) => card.format === CARD_FORMAT.guess);

    expect([cards.length, guesses.length, partial]).toEqual([size, 1, size < 10]);
  });

  it('does not number guess cards apart from the rest', () => {
    const ctx = guessContext(GUARD_TRACKS, 'ids', ['Love Story', 'Shake It Off']);
    const { cards } = buildQuiz(GUARD_TRACKS, ctx);

    expect(cards.map(({ card }) => card.id)).toEqual(cards.map((_, index) => `c${index + 1}`));
  });
});
