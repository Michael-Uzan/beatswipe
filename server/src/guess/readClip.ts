import { API_ERROR_CODE, CARD_FORMAT } from '@beatswipe/shared';

import { AppError } from '../app/AppError';
import { API_ERROR_MESSAGE } from '../consts/apiError.consts';
import { HTTP_STATUS } from '../consts/http.consts';
import { findQuiz } from '../quiz/answerCard';
import type { QuizDeps } from '../types/quiz.types';
import { clipForTry } from './clipForTry.utils';

function clipNotFound(): AppError {
  return new AppError(
    API_ERROR_CODE.clipNotFound,
    HTTP_STATUS.notFound,
    API_ERROR_MESSAGE.clipNotFound,
  );
}

function clipLocked(): AppError {
  return new AppError(
    API_ERROR_CODE.clipLocked,
    HTTP_STATUS.forbidden,
    API_ERROR_MESSAGE.clipLocked,
  );
}

export function parseClip(param: string): 1 | 2 {
  if (param === '1') {
    return 1;
  }
  if (param === '2') {
    return 2;
  }
  throw clipNotFound();
}

export async function readClip(
  quizId: string,
  cardId: string,
  clip: 1 | 2,
  deps: QuizDeps,
): Promise<Uint8Array> {
  const quiz = await findQuiz(quizId, deps.quizzes);
  const stored = quiz.cards.find((candidate) => candidate.card.id === cardId);
  if (stored?.answer.format !== CARD_FORMAT.guess) {
    throw clipNotFound();
  }
  const isFinished = quiz.answers.some((entry) => entry.cardId === stored.card.id);
  const usedTries = quiz.tries[stored.card.id]?.length ?? 0;
  if (!isFinished && clip > clipForTry(usedTries + 1)) {
    throw clipLocked();
  }
  const song = await deps.guess.songs.find(stored.answer.isrc);
  const wav = song?.clips[clip - 1]?.wav;
  if (!wav) {
    throw clipNotFound();
  }

  return wav;
}
