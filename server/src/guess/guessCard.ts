import {
  API_ERROR_CODE,
  CARD_FORMAT,
  GUESS_STATUS,
  type GuessClue,
  type GuessRequest,
  type GuessResponse,
} from '@beatswipe/shared';

import { AppError } from '../app/AppError';
import { GUESS } from '../config/guess.config';
import { API_ERROR_MESSAGE } from '../consts/apiError.consts';
import { HTTP_STATUS } from '../consts/http.consts';
import { alreadyAnswered, findCard, findQuiz } from '../quiz/answerCard';
import { wrongAnswerType } from '../quiz/gradeAnswer';
import type { QuizStore } from '../types/quiz.types';
import { blanksOf } from './blanks.utils';
import { isCorrectGuess } from './checkGuess.utils';
import { clipForTry } from './clipForTry.utils';
import { guessReveal } from './guessReveal';

function tryConflict(): AppError {
  return new AppError(
    API_ERROR_CODE.tryConflict,
    HTTP_STATUS.conflict,
    API_ERROR_MESSAGE.tryConflict,
  );
}

function clueAfter(usedTries: number, title: string): GuessClue {
  const triesLeft = GUESS.tries - usedTries;
  const withLetters = usedTries + 1 >= GUESS.lettersFromTry;
  const blanks = blanksOf(title, withLetters);
  const clip = clipForTry(usedTries + 1);

  return { triesLeft, blanks, clip };
}

export async function guessCard(
  quizId: string,
  request: GuessRequest,
  quizzes: QuizStore,
): Promise<GuessResponse> {
  const quiz = await findQuiz(quizId, quizzes);
  const stored = findCard(quiz, request.cardId);
  const { answer } = stored;
  if (answer.format !== CARD_FORMAT.guess) {
    throw wrongAnswerType();
  }
  const cardId = stored.card.id;
  if (quiz.answers.some((entry) => entry.cardId === cardId)) {
    throw alreadyAnswered();
  }
  const used = quiz.tries[cardId] ?? [];
  const { guess } = request;
  const correct = guess !== null && isCorrectGuess(guess, answer.accepted, answer.otherTitles);
  const entry = { guess, correct };
  const tries = [...used, entry];
  const isFinal = correct || tries.length >= GUESS.tries;
  const final = isFinal ? { cardId, answer: guess, correct } : null;
  if (!(await quizzes.recordTry(quiz.id, cardId, used.length, entry, final))) {
    throw tryConflict();
  }
  if (isFinal) {
    const reveal = guessReveal(stored, tries);

    return { status: GUESS_STATUS.done, reveal };
  }
  const clue = clueAfter(tries.length, answer.title);

  return { status: GUESS_STATUS.tryAgain, clue };
}
