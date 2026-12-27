import { historyOf } from '../quiz/historyOf';
import type { PlayHistory } from '../types/templates.types';
import type { NewQuiz, QuizAnswerEntry, QuizStore, StoredQuiz } from '../types/quiz.types';

// Test double: quizzes in a Map, ids q1, q2, …
export class FakeQuizStore implements QuizStore {
  readonly quizzes = new Map<string, StoredQuiz>();

  create(quiz: NewQuiz): Promise<StoredQuiz> {
    const stored = { ...quiz, id: `q${this.quizzes.size + 1}` };
    this.quizzes.set(stored.id, stored);

    return Promise.resolve(stored);
  }

  findById(id: string): Promise<StoredQuiz | null> {
    return Promise.resolve(this.quizzes.get(id) ?? null);
  }

  recentHistory(playlistId: string, limit: number): Promise<PlayHistory> {
    const newestFirst = [...this.quizzes.values()]
      .filter((quiz) => quiz.playlistId === playlistId)
      .sort((first, second) => second.createdAt.getTime() - first.createdAt.getTime())
      .slice(0, limit);

    return Promise.resolve(historyOf(newestFirst));
  }

  recordAnswer(id: string, entry: QuizAnswerEntry): Promise<boolean> {
    const quiz = this.quizzes.get(id);
    if (!quiz || quiz.answers.some((answer) => answer.cardId === entry.cardId)) {
      return Promise.resolve(false);
    }
    this.quizzes.set(id, { ...quiz, answers: [...quiz.answers, entry] });

    return Promise.resolve(true);
  }
}
