import { CARD_FORMAT, CARD_ORIGIN, TOPIC } from '@beatswipe/shared';

import { DIFFICULTY } from '../consts/templates.consts';
import type { StoredQuiz } from '../types/quiz.types';
import type { CardAnswer, StoredCard } from '../types/templates.types';

const OPTIONS = ['a', 'b', 'c', 'd'].map((id) => ({ id, label: `Option ${id}` }));

export const SWIPE_TRUE: CardAnswer = { format: CARD_FORMAT.swipe, truth: true };
export const SINGLE_B: CardAnswer = {
  format: CARD_FORMAT.single,
  options: OPTIONS,
  correctId: 'b',
};
export const MULTI_AC: CardAnswer = {
  format: CARD_FORMAT.multi,
  options: OPTIONS,
  correctIds: ['a', 'c'],
};
export const MULTI_ABCD: CardAnswer = {
  format: CARD_FORMAT.multi,
  options: OPTIONS,
  correctIds: ['a', 'b', 'c', 'd'],
};

function correctAnswerOf(answer: CardAnswer): StoredCard['reveal']['correctAnswer'] {
  if (answer.format === CARD_FORMAT.swipe) {
    return answer.truth;
  }

  return answer.format === CARD_FORMAT.single ? answer.correctId : answer.correctIds;
}

export function storedCard(id: string, answer: CardAnswer = SWIPE_TRUE): StoredCard {
  const stored: StoredCard = {
    card: {
      id,
      format: answer.format,
      text: `Card ${id}`,
      options: answer.format === CARD_FORMAT.swipe ? null : answer.options,
      trackNumbers: [1],
      topics: [TOPIC.releaseHistory],
      origin: CARD_ORIGIN.template,
      anchorWorld: null,
    },
    answer,
    reveal: {
      correctAnswer: correctAnswerOf(answer),
      correctOptionIds: answer.format === CARD_FORMAT.swipe ? null : [],
      explanation: `Because ${id}.`,
      didYouKnow: { text: `Fact ${id}.`, sourceUrl: null },
    },
    fingerprint: `check-${id}|ISRC1|-`,
    anchorId: null,
    difficulty: DIFFICULTY.obvious,
  };

  return stored;
}

export function storedQuiz(overrides: Partial<StoredQuiz> = {}): StoredQuiz {
  const quiz: StoredQuiz = {
    id: 'q1',
    playlistId: 'pl1',
    seed: 'seed',
    createdAt: new Date('2026-12-27T10:00:00Z'),
    tracks: [{ trackNumber: 1, artist: 'Cranberries', title: 'Zombie' }],
    cards: ['c1', 'c2', 'c3', 'c4', 'c5'].map((id) => storedCard(id)),
    answers: [],
    partial: false,
    ...overrides,
  };

  return quiz;
}
