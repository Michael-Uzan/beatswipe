import { FakeQuizStore } from '../db/FakeQuizStore';
import { type FakeEnrichDeps, fakeEnrichDeps } from '../enrich/fakeEnrichDeps';
import { fakeGuessDeps } from '../guess/fakeGuessDeps';
import type { QuizDeps } from '../types/quiz.types';

export interface FakeQuizDeps extends QuizDeps {
  enrich: FakeEnrichDeps;
  quizzes: FakeQuizStore;
}

// Test helper: fake enrich + quiz store, seeds seed-1, seed-2, …
export function fakeQuizDeps(overrides: Partial<FakeQuizDeps> = {}): FakeQuizDeps {
  let seeds = 0;

  return {
    enrich: fakeEnrichDeps(),
    quizzes: new FakeQuizStore(),
    guess: fakeGuessDeps().deps,
    anchors: [],
    comparisons: [],
    newSeed: () => {
      seeds += 1;

      return `seed-${seeds}`;
    },
    currentYear: () => 2026,
    ...overrides,
  };
}
