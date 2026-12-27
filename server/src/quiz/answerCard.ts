import { API_ERROR_CODE, type AnswerRequest, type Reveal } from '@beatswipe/shared';

import { AppError } from '../app/AppError';
import { API_ERROR_MESSAGE } from '../consts/apiError.consts';
import { HTTP_STATUS } from '../consts/http.consts';
import type { QuizStore, StoredQuiz } from '../types/quiz.types';
import { gradeAnswer } from './gradeAnswer';

function alreadyAnswered(): AppError {
  return new AppError(
    API_ERROR_CODE.alreadyAnswered,
    HTTP_STATUS.conflict,
    API_ERROR_MESSAGE.alreadyAnswered,
  );
}

export async function findQuiz(quizId: string, quizzes: QuizStore): Promise<StoredQuiz> {
  const quiz = await quizzes.findById(quizId);
  if (!quiz) {
    throw new AppError(
      API_ERROR_CODE.quizNotFound,
      HTTP_STATUS.notFound,
      API_ERROR_MESSAGE.quizNotFound,
    );
  }

  return quiz;
}

// One answer per card. A wrong-type answer throws before anything is recorded.
export async function answerCard(
  quizId: string,
  request: AnswerRequest,
  quizzes: QuizStore,
): Promise<Reveal> {
  const quiz = await findQuiz(quizId, quizzes);
  const stored = quiz.cards.find((candidate) => candidate.card.id === request.cardId);
  if (!stored) {
    throw new AppError(
      API_ERROR_CODE.cardNotFound,
      HTTP_STATUS.notFound,
      API_ERROR_MESSAGE.cardNotFound,
    );
  }
  if (quiz.answers.some((entry) => entry.cardId === request.cardId)) {
    throw alreadyAnswered();
  }
  const reveal = gradeAnswer(stored, request.answer);
  const entry = { cardId: request.cardId, answer: request.answer, correct: reveal.correct };
  // false here means a parallel request answered this card first.
  if (!(await quizzes.recordAnswer(quiz.id, entry))) {
    throw alreadyAnswered();
  }

  return reveal;
}
