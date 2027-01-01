import { API_ERROR_CODE, CARD_FORMAT } from '@beatswipe/shared';
import type { AnswerValue, Reveal } from '@beatswipe/shared';

import { AppError } from '../app/AppError';
import { API_ERROR_MESSAGE } from '../consts/apiError.consts';
import { HTTP_STATUS } from '../consts/http.consts';
import type { StoredAnswer, StoredCard } from '../types/templates.types';

export function wrongAnswerType(): AppError {
  return new AppError(
    API_ERROR_CODE.wrongAnswerType,
    HTTP_STATUS.badRequest,
    API_ERROR_MESSAGE.wrongAnswerType,
  );
}

// Multi is all-or-nothing: the picked set must equal the correct set.
function sameSet(picked: string[], correct: string[]): boolean {
  const pickedSet = new Set(picked);
  const same = pickedSet.size === correct.length && correct.every((id) => pickedSet.has(id));

  return same;
}

function isCorrect(cardAnswer: StoredAnswer, answer: AnswerValue): boolean {
  // Guess cards are graded try by try on their own route.
  if (cardAnswer.format === CARD_FORMAT.guess) {
    throw wrongAnswerType();
  }
  if (cardAnswer.format === CARD_FORMAT.swipe) {
    if (typeof answer !== 'boolean') {
      throw wrongAnswerType();
    }

    return answer === cardAnswer.truth;
  }
  if (cardAnswer.format === CARD_FORMAT.single) {
    if (typeof answer !== 'string') {
      throw wrongAnswerType();
    }

    return answer === cardAnswer.correctId;
  }
  if (!Array.isArray(answer)) {
    throw wrongAnswerType();
  }

  return sameSet(answer, cardAnswer.correctIds);
}

export function gradeAnswer(stored: StoredCard, answer: AnswerValue): Reveal {
  const correct = isCorrect(stored.answer, answer);

  return { correct, ...stored.reveal, song: null };
}
