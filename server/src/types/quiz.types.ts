import type { AnswerValue, QuizTrackListItem } from '@beatswipe/shared';

import type { Anchor } from './anchor.types';
import type { EnrichDeps } from './enrich.types';
import type { Comparison } from './place.types';
import type { PlayHistory, StoredCard } from './templates.types';

export interface QuizAnswerEntry {
  cardId: string;
  answer: AnswerValue;
  correct: boolean;
}

// Cards are stored with their answers; /generate strips them before sending.
export interface StoredQuiz {
  id: string;
  playlistId: string;
  seed: string;
  createdAt: Date;
  tracks: QuizTrackListItem[];
  cards: StoredCard[];
  answers: QuizAnswerEntry[];
  partial: boolean;
}

export type NewQuiz = Omit<StoredQuiz, 'id'>;

export interface QuizStore {
  create: (quiz: NewQuiz) => Promise<StoredQuiz>;
  findById: (id: string) => Promise<StoredQuiz | null>;
  // Newest first: what this playlist's last `limit` quizzes showed.
  recentHistory: (playlistId: string, limit: number) => Promise<PlayHistory>;
  // false when that card already has an answer.
  recordAnswer: (id: string, entry: QuizAnswerEntry) => Promise<boolean>;
}

export interface BuildQuizContext {
  currentYear: number;
  seed: string;
  // Approved anchors only.
  anchors: Anchor[];
  history: PlayHistory;
  comparisons: Comparison[];
  playlistLengthsSec: number[];
}

export interface BuiltQuiz {
  cards: StoredCard[];
  partial: boolean;
}

export interface QuizDeps {
  enrich: EnrichDeps;
  quizzes: QuizStore;
  // Approved anchors, loaded once at startup.
  anchors: Anchor[];
  // Built once at startup from the approved places.
  comparisons: Comparison[];
  newSeed: () => string;
  currentYear: () => number;
}
