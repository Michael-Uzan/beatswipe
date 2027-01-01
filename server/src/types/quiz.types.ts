import type { AnswerValue, QuizTrackListItem } from '@beatswipe/shared';

import type { Anchor } from './anchor.types';
import type { EnrichDeps } from './enrich.types';
import type { GuessDeps, PreparedGuess } from './guess.types';
import type { Comparison } from './place.types';
import type { PlayHistory, StoredCard } from './templates.types';

export interface QuizAnswerEntry {
  cardId: string;
  // null = the last try of a guess card was skipped.
  answer: AnswerValue | null;
  correct: boolean;
}

// guess null = the player skipped the try.
export interface GuessTry {
  guess: string | null;
  correct: boolean;
}

export interface PlaylistFacts {
  lengthsSec: number[];
  // By ISRC.
  views: Map<string, number>;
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
  // By card id, guess cards only.
  tries: Record<string, GuessTry[]>;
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
  // Adds the tries, and the answer when `final` is set. false when the card no longer has
  // `usedTries` tries or already has an answer.
  recordTry: (
    id: string,
    cardId: string,
    usedTries: number,
    added: GuessTry[],
    final: QuizAnswerEntry | null,
  ) => Promise<boolean>;
}

export interface BuildQuizContext {
  currentYear: number;
  seed: string;
  // Approved anchors only.
  anchors: Anchor[];
  history: PlayHistory;
  comparisons: Comparison[];
  playlistLengthsSec: number[];
  // Songs ready to be guessed; [] builds a quiz of template cards only.
  guesses: PreparedGuess[];
}

export interface BuiltQuiz {
  cards: StoredCard[];
  partial: boolean;
}

export interface QuizDeps {
  enrich: EnrichDeps;
  quizzes: QuizStore;
  guess: GuessDeps;
  // Approved anchors, loaded once at startup.
  anchors: Anchor[];
  // Built once at startup from the approved places.
  comparisons: Comparison[];
  newSeed: () => string;
  currentYear: () => number;
}
