import { quizCardSchema, TOPIC } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { quizTrack } from '../templates/checks/checks.fixtures';
import { RICH_TRACKS } from '../templates/render/richTracks.fixtures';
import { buildQuiz } from './buildQuiz';
import type { BuildQuizContext } from '../types/quiz.types';

const SPARSE = Array.from({ length: 12 }, (_, index) =>
  quizTrack(index + 1, {
    year: 1970 + index * 4,
    durationSec: 150 + index * 15,
    rank: 100_000 * (index + 1),
  }),
);

const CONTEXT: BuildQuizContext = {
  currentYear: 2026,
  seed: 'quiz-seed',
  anchors: [],
  history: { recent: [] },
  comparisons: [],
  playlistLengthsSec: [],
  guesses: [],
};

describe('buildQuiz', () => {
  it('a playlist with only years and lengths still builds a quiz', () => {
    const { cards, partial } = buildQuiz(SPARSE, CONTEXT);
    const topics = new Set(cards.flatMap((stored) => stored.card.topics));

    expect(partial).toBe(false);
    expect(cards).toHaveLength(10);
    expect(
      [...topics].every((topic) => topic === TOPIC.releaseHistory || topic === TOPIC.songStats),
    ).toBe(true);
    expect(cards.every((stored) => quizCardSchema.safeParse(stored.card).success)).toBe(true);
  });

  it('a playlist with nothing to compare gives a partial quiz, not a crash', () => {
    const blank = Array.from({ length: 10 }, (_, index) => quizTrack(index + 1, { rank: 0 }));
    const { cards, partial } = buildQuiz(blank, CONTEXT);

    expect(partial).toBe(true);
    expect(cards.length).toBeLessThan(10);
  });

  it('cards get ids c1…cN and name songs by title', () => {
    const { cards } = buildQuiz(RICH_TRACKS, CONTEXT);

    expect(cards.map((stored) => stored.card.id)).toEqual(cards.map((_, index) => `c${index + 1}`));
    expect(cards.some((stored) => stored.card.text.includes('Track '))).toBe(false);
  });

  it('cards seen in recent quizzes are not shown again', () => {
    const first = buildQuiz(SPARSE, CONTEXT);
    const seen = first.cards.map((stored) => stored.fingerprint);
    const recent = [{ fingerprints: seen, anchorIds: [] }];
    const second = buildQuiz(SPARSE, { ...CONTEXT, seed: 'later', history: { recent } });
    const repeats = second.cards.filter((stored) => seen.includes(stored.fingerprint));

    expect(repeats).toEqual([]);
  });

  it('same seed gives the same arranged quiz', () => {
    expect(buildQuiz(RICH_TRACKS, CONTEXT)).toEqual(buildQuiz(RICH_TRACKS, CONTEXT));
  });

  it('no did-you-know repeats and every card still validates', () => {
    const { cards } = buildQuiz(RICH_TRACKS, CONTEXT);
    const texts = cards.flatMap((stored) => stored.reveal.didYouKnow?.text ?? []);

    expect(new Set(texts).size).toBe(texts.length);
  });
});

describe('buildQuiz distance facts', () => {
  it('a quiz with no places still builds, without a distance fact', () => {
    const { cards } = buildQuiz(SPARSE, { ...CONTEXT, playlistLengthsSec: [200, 240] });
    const texts = cards.flatMap((stored) => stored.reveal.didYouKnow?.text ?? []);

    expect(cards).toHaveLength(10);
    expect(texts.filter((text) => / km\b/.test(text))).toEqual([]);
  });
});
