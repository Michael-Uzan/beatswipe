import {
  type AnswerRequest,
  answerRequestSchema,
  type GenerateQuizRequest,
  generateQuizRequestSchema,
} from '@beatswipe/shared';
import { type Request, Router } from 'express';

import { validateBody } from '../app/validateBody';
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
  router.get('/api/quiz/:quizId/summary', async (req: Request<{ quizId: string }>, res) => {
    const quiz = await findQuiz(req.params.quizId, deps.quizzes);
    res.json(summarizeQuiz(quiz));
  });

  return router;
}
