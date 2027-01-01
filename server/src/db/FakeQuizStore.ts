import { historyOf } from '../quiz/historyOf';
import type { PlayHistory } from '../types/templates.types';
import type {
  GuessTry,
  NewQuiz,
  QuizAnswerEntry,
  QuizStore,
  StoredQuiz,
} from '../types/quiz.types';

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

  recordTry(
    id: string,
    cardId: string,
    usedTries: number,
    added: GuessTry[],
    final: QuizAnswerEntry | null,
  ): Promise<boolean> {
    const quiz = this.quizzes.get(id);
    const used = quiz?.tries[cardId];
    const answered = quiz?.answers.some((answer) => answer.cardId === cardId);
    if (!quiz || used?.length !== usedTries || answered) {
      return Promise.resolve(false);
    }
    const tries = { ...quiz.tries, [cardId]: [...used, ...added] };
    const answers = final ? [...quiz.answers, final] : quiz.answers;
    this.quizzes.set(id, { ...quiz, tries, answers });

    return Promise.resolve(true);
  }
}
