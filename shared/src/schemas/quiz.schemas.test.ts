import { describe, expect, it } from 'vitest';

import {
  answerRequestSchema,
  generateQuizResponseSchema,
  guessRequestSchema,
  quizCardSchema,
  revealSchema,
} from './quiz.schemas';

const swipeCard = {
  id: 'c1',
  format: 'swipe',
  text: 'Track 3 ("Zombie") came out before Track 5 ("Hurt").',
  options: null,
  trackNumbers: [3, 5],
  topics: ['RELEASE_HISTORY'],
  origin: 'template',
  anchorWorld: null,
  guess: null,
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

const guessCard = {
  ...swipeCard,
  id: 'c3',
  format: 'guess',
  text: 'Which song is this?',
  trackNumbers: [],
  topics: ['STORIES'],
  guess: { triesLeft: 3, blanks: '______', clip: 1 },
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

  it('a guess card has a clue and no options', () => {
    const withOptions = { ...guessCard, options: singleCard.options };
    const withoutClue = { ...guessCard, guess: null };

    expect(quizCardSchema.safeParse(guessCard).success).toBe(true);
    expect(quizCardSchema.safeParse(withOptions).success).toBe(false);
    expect(quizCardSchema.safeParse(withoutClue).success).toBe(false);
  });

  it('a clue on a card that is not a guess card is rejected', () => {
    const swipeWithClue = { ...swipeCard, guess: guessCard.guess };

    expect(quizCardSchema.safeParse(swipeWithClue).success).toBe(false);
  });
});

describe('generateQuizResponseSchema', () => {
  it('rejects a song list, which would name the guess songs', () => {
    const response = { quizId: 'q1', cards: [swipeCard], partial: false };
    const tracks = [{ trackNumber: 1, artist: 'Cranberries', title: 'Zombie' }];

    expect(generateQuizResponseSchema.safeParse(response).success).toBe(true);
    expect(generateQuizResponseSchema.safeParse({ ...response, tracks }).success).toBe(false);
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

describe('guessRequestSchema', () => {
  it('accepts a skipped try but not an empty or over-long guess', () => {
    const parse = (guess: string | null) => guessRequestSchema.safeParse({ cardId: 'c1', guess });

    expect(parse(null).success).toBe(true);
    expect(parse('Zombie').success).toBe(true);
    expect(parse('').success).toBe(false);
    expect(parse('   ').success).toBe(false);
    expect(parse('z'.repeat(201)).success).toBe(false);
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
      song: null,
    };

    expect(revealSchema.safeParse(reveal).success).toBe(true);
  });

  it('requires the didYouKnow key to be present', () => {
    const reveal = {
      correct: true,
      correctAnswer: true,
      explanation: 'Track 3 is from 1994, Track 5 from 2002.',
      correctOptionIds: null,
      song: null,
    };
    const withFact = { ...reveal, didYouKnow: { text: 'A fact.', sourceUrl: null, kind: 'fact' } };
    const unlabelled = { ...reveal, didYouKnow: { text: 'A fact.', sourceUrl: null } };

    expect(revealSchema.safeParse(reveal).success).toBe(false);
    expect(revealSchema.safeParse(withFact).success).toBe(true);
    expect(revealSchema.safeParse(unlabelled).success).toBe(false);
  });
});
