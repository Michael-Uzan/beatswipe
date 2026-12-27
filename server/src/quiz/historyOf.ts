import type { PlayHistory, StoredCard } from '../types/templates.types';

type SeenCard = Pick<StoredCard, 'fingerprint' | 'anchorId'>;

// Quizzes newest first → what each one showed, for the picker's no-repeat rule.
export function historyOf(quizzes: { cards: SeenCard[] }[]): PlayHistory {
  const recent = quizzes.map((quiz) => ({
    fingerprints: quiz.cards.map((card) => card.fingerprint),
    anchorIds: quiz.cards.flatMap((card) => (card.anchorId === null ? [] : [card.anchorId])),
  }));

  return { recent };
}
