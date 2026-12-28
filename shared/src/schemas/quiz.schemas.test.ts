import { describe, expect, it } from 'vitest';

import { answerRequestSchema, quizCardSchema, revealSchema } from './quiz.schemas';

const swipeCard = {
  id: 'c1',
  format: 'swipe',
  text: 'Track 3 ("Zombie") came out before Track 5 ("Hurt").',
  options: null,
  trackNumbers: [3, 5],
  topics: ['RELEASE_HISTORY'],
  origin: 'template',
  anchorWorld: null,
};

const singleCard = {
  ...swipeCard,
  id: 'c2',
  format: 'single',
  text: 'Which song is the oldest?',
  options: [
    { id: 'a', label: 'Track 1' },
    { id: 'b', label: 'Track 2' },
  ],
  trackNumbers: [1, 2],
};

describe('quizCardSchema', () => {
  it('accepts a swipe card and a single card', () => {
    expect(quizCardSchema.safeParse(swipeCard).success).toBe(true);
    expect(quizCardSchema.safeParse(singleCard).success).toBe(true);
  });

  it('a card with a correct field is rejected', () => {
    const leaky = { ...swipeCard, correct: true };

    expect(quizCardSchema.safeParse(leaky).success).toBe(false);
  });

  it('a card needs one or two topics', () => {
    const none = { ...swipeCard, topics: [] };
    const three = { ...swipeCard, topics: ['LYRICS', 'STORIES', 'SONG_STATS'] };
    const two = { ...swipeCard, topics: ['LYRICS', 'STORIES'] };

    expect(quizCardSchema.safeParse(none).success).toBe(false);
    expect(quizCardSchema.safeParse(three).success).toBe(false);
    expect(quizCardSchema.safeParse(two).success).toBe(true);
  });

  it('options are null on swipe cards', () => {
    const swipeWithOptions = { ...swipeCard, options: singleCard.options };
    const singleWithoutOptions = { ...singleCard, options: null };

    expect(quizCardSchema.safeParse(swipeWithOptions).success).toBe(false);
    expect(quizCardSchema.safeParse(singleWithoutOptions).success).toBe(false);
  });
});

describe('answerRequestSchema', () => {
  it('answer accepts boolean, option id, or option id list', () => {
    const answers = [true, 'a', ['a', 'b']];
    const parsed = answers.map((answer) => answerRequestSchema.safeParse({ cardId: 'c1', answer }));

    expect(parsed.every((result) => result.success)).toBe(true);
    expect(answerRequestSchema.safeParse({ cardId: 'c1', answer: 3 }).success).toBe(false);
  });
});

describe('revealSchema', () => {
  it('accepts a null didYouKnow', () => {
    const reveal = {
      correct: true,
      correctAnswer: true,
      explanation: 'Track 3 is from 1994.',
      didYouKnow: null,
      correctOptionIds: null,
    };

    expect(revealSchema.safeParse(reveal).success).toBe(true);
  });

  it('requires the didYouKnow key to be present', () => {
    const reveal = {
      correct: true,
      correctAnswer: true,
      explanation: 'Track 3 is from 1994, Track 5 from 2002.',
      correctOptionIds: null,
    };
    const withFact = { ...reveal, didYouKnow: { text: 'A fact.', sourceUrl: null } };

    expect(revealSchema.safeParse(reveal).success).toBe(false);
    expect(revealSchema.safeParse(withFact).success).toBe(true);
  });
});
