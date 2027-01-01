import { CARD_FORMAT, CARD_ORIGIN, REVEAL_NOTE, TOPIC } from '@beatswipe/shared';

import { DIFFICULTY } from '../consts/templates.consts';
import type { StoredQuiz } from '../types/quiz.types';
import type { CardAnswer, StoredAnswer, StoredCard } from '../types/templates.types';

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

export const GUESS_ZOMBIE: StoredAnswer = {
  format: CARD_FORMAT.guess,
  isrc: 'ISRC1',
  title: 'Zombie',
  accepted: ['Zombie'],
  otherTitles: [],
};

export const ZOMBIE_FACTS: NonNullable<StoredCard['reveal']['song']> = {
  title: 'Zombie',
  artist: 'The Cranberries',
  year: 1994,
  album: 'No Need to Argue',
  imageUrl: null,
  chorus: null,
  impact: null,
};

function correctAnswerOf(answer: StoredAnswer): StoredCard['reveal']['correctAnswer'] {
  if (answer.format === CARD_FORMAT.swipe) {
    return answer.truth;
  }
  if (answer.format === CARD_FORMAT.guess) {
    return answer.title;
  }

  return answer.format === CARD_FORMAT.single ? answer.correctId : answer.correctIds;
}

export function storedCard(id: string, answer: StoredAnswer = SWIPE_TRUE): StoredCard {
  const hasOptions = answer.format === CARD_FORMAT.single || answer.format === CARD_FORMAT.multi;
  const clue: StoredCard['card']['guess'] =
    answer.format === CARD_FORMAT.guess ? { triesLeft: 3, blanks: '______', clip: 1 } : null;
  const stored: StoredCard = {
    card: {
      id,
      format: answer.format,
      text: `Card ${id}`,
      options: hasOptions ? answer.options : null,
      trackNumbers: [1],
      topics: [TOPIC.releaseHistory],
      origin: CARD_ORIGIN.template,
      anchorWorld: null,
      guess: clue,
    },
    answer,
    reveal: {
      correctAnswer: correctAnswerOf(answer),
      correctOptionIds: hasOptions ? [] : null,
      explanation: `Because ${id}.`,
      didYouKnow: { text: `Fact ${id}.`, sourceUrl: null, kind: REVEAL_NOTE.fact },
      song: answer.format === CARD_FORMAT.guess ? ZOMBIE_FACTS : null,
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
    tries: {},
    partial: false,
    ...overrides,
  };

  return quiz;
}
