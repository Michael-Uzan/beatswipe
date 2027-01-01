import { API_ERROR_CODE, REVEAL_NOTE } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { gradeAnswer } from './gradeAnswer';
import {
  GUESS_ZOMBIE,
  MULTI_ABCD,
  MULTI_AC,
  SINGLE_B,
  storedCard,
  SWIPE_TRUE,
} from './quiz.fixtures';

describe('gradeAnswer', () => {
  it('a swipe is correct when it matches the truth', () => {
    const card = storedCard('c1', SWIPE_TRUE);

    expect(gradeAnswer(card, true).correct).toBe(true);
    expect(gradeAnswer(card, false).correct).toBe(false);
  });

  it('a single is correct only with the right option id', () => {
    const card = storedCard('c1', SINGLE_B);

    expect(gradeAnswer(card, 'b').correct).toBe(true);
    expect(gradeAnswer(card, 'a').correct).toBe(false);
  });

  it('multi is correct only with exactly the right set', () => {
    const card = storedCard('c1', MULTI_AC);

    expect(gradeAnswer(card, ['c', 'a']).correct).toBe(true);
    expect(gradeAnswer(card, ['a']).correct).toBe(false);
    expect(gradeAnswer(card, ['a', 'c', 'd']).correct).toBe(false);
    expect(gradeAnswer(card, []).correct).toBe(false);
  });

  it('a multi with all 4 correct wants all 4, in any order', () => {
    const card = storedCard('c1', MULTI_ABCD);

    expect(gradeAnswer(card, ['a', 'b', 'c']).correct).toBe(false);
    expect(gradeAnswer(card, ['d', 'b', 'a', 'c']).correct).toBe(true);
  });

  it('a boolean answer to a multi card is a wrong answer type', () => {
    const card = storedCard('c1', MULTI_AC);

    expect(() => gradeAnswer(card, true)).toThrow(
      expect.objectContaining({ code: API_ERROR_CODE.wrongAnswerType, status: 400 }),
    );
    expect(() => gradeAnswer(storedCard('c2', SWIPE_TRUE), 'a')).toThrow(
      expect.objectContaining({ code: API_ERROR_CODE.wrongAnswerType }),
    );
    expect(() => gradeAnswer(storedCard('c3', SINGLE_B), ['b'])).toThrow(
      expect.objectContaining({ code: API_ERROR_CODE.wrongAnswerType }),
    );
  });

  it('a guess card cannot be answered here, so its tries cannot be skipped', () => {
    const card = storedCard('c1', GUESS_ZOMBIE);
    const wrongType: unknown = expect.objectContaining({ code: API_ERROR_CODE.wrongAnswerType });

    expect(() => gradeAnswer(card, true)).toThrow(wrongType);
    expect(() => gradeAnswer(card, 'Zombie')).toThrow(wrongType);
    expect(() => gradeAnswer(card, ['Zombie'])).toThrow(wrongType);
  });

  it('the reveal carries the stored explanation and did-you-know', () => {
    const reveal = gradeAnswer(storedCard('c1', SINGLE_B), 'b');

    expect(reveal).toEqual({
      correct: true,
      correctAnswer: 'b',
      correctOptionIds: [],
      explanation: 'Because c1.',
      didYouKnow: { text: 'Fact c1.', sourceUrl: null, kind: REVEAL_NOTE.fact },
      song: null,
    });
  });
});
