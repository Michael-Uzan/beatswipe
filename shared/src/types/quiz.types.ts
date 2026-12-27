import type { z } from 'zod';

import type { ANCHOR_WORLD, CARD_FORMAT, CARD_ORIGIN, TOPIC } from '../consts/quiz.consts';
import type {
  answerRequestSchema,
  generateQuizRequestSchema,
  generateQuizResponseSchema,
  quizCardSchema,
  quizSummaryResponseSchema,
  quizTrackListItemSchema,
  revealSchema,
} from '../schemas/quiz.schemas';

export type CardFormat = (typeof CARD_FORMAT)[keyof typeof CARD_FORMAT];

export type Topic = (typeof TOPIC)[keyof typeof TOPIC];

export type CardOrigin = (typeof CARD_ORIGIN)[keyof typeof CARD_ORIGIN];

export type AnchorWorld = (typeof ANCHOR_WORLD)[keyof typeof ANCHOR_WORLD];

export interface CardOption {
  id: string;
  label: string;
}

export type AnswerValue = boolean | string | string[];

export type QuizCard = z.infer<typeof quizCardSchema>;

export type Reveal = z.infer<typeof revealSchema>;

export type QuizTrackListItem = z.infer<typeof quizTrackListItemSchema>;

export type GenerateQuizRequest = z.infer<typeof generateQuizRequestSchema>;

export type GenerateQuizResponse = z.infer<typeof generateQuizResponseSchema>;

export type AnswerRequest = z.infer<typeof answerRequestSchema>;

export type QuizSummaryResponse = z.infer<typeof quizSummaryResponseSchema>;
