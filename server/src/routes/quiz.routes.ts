import {
  type AnswerRequest,
  answerRequestSchema,
  type GenerateQuizRequest,
  generateQuizRequestSchema,
  type GuessRequest,
  guessRequestSchema,
} from '@beatswipe/shared';
import { type Request, Router } from 'express';

import { validateBody } from '../app/validateBody';
import { CLIP_HEADERS } from '../consts/guess.consts';
import { guessCard } from '../guess/guessCard';
import { parseClip, readClip } from '../guess/readClip';
import { answerCard, findQuiz } from '../quiz/answerCard';
import { generateQuiz } from '../quiz/generateQuiz';
import { summarizeQuiz } from '../quiz/summarizeQuiz';
import type { QuizDeps } from '../types/quiz.types';

export function createQuizRouter(deps: QuizDeps): Router {
  const router = Router();
  router.post('/api/quiz/generate', validateBody(generateQuizRequestSchema), async (req, res) => {
    const { playlistId } = req.body as GenerateQuizRequest;
    res.json(await generateQuiz(playlistId, deps));
  });
  router.post(
    '/api/quiz/:quizId/answer',
    validateBody(answerRequestSchema),
    async (req: Request<{ quizId: string }>, res) => {
      const reveal = await answerCard(req.params.quizId, req.body as AnswerRequest, deps.quizzes);
      res.json(reveal);
    },
  );
  router.post(
    '/api/quiz/:quizId/guess',
    validateBody(guessRequestSchema),
    async (req: Request<{ quizId: string }>, res) => {
      const result = await guessCard(req.params.quizId, req.body as GuessRequest, deps.quizzes);
      res.json(result);
    },
  );
  router.get(
    '/api/quiz/:quizId/cards/:cardId/clips/:clip',
    async (req: Request<{ quizId: string; cardId: string; clip: string }>, res) => {
      const { quizId, cardId, clip } = req.params;
      const wav = await readClip(quizId, cardId, parseClip(clip), deps);
      res.set(CLIP_HEADERS).send(Buffer.from(wav));
    },
  );
  router.get('/api/quiz/:quizId/summary', async (req: Request<{ quizId: string }>, res) => {
    const quiz = await findQuiz(req.params.quizId, deps.quizzes);
    res.json(summarizeQuiz(quiz));
  });

  return router;
}
