import type { z } from 'zod';

import type {
  ANCHOR_WORLD,
  CARD_FORMAT,
  CARD_ORIGIN,
  REVEAL_NOTE,
  TOPIC,
} from '../consts/quiz.consts';
import type {
  answerRequestSchema,
  generateQuizRequestSchema,
  generateQuizResponseSchema,
  guessRequestSchema,
  guessResponseSchema,
  quizCardSchema,
  quizSummaryResponseSchema,
  quizTrackListItemSchema,
  revealSchema,
} from '../schemas/quiz.schemas';

export type CardFormat = (typeof CARD_FORMAT)[keyof typeof CARD_FORMAT];

export type Topic = (typeof TOPIC)[keyof typeof TOPIC];

export type RevealNote = (typeof REVEAL_NOTE)[keyof typeof REVEAL_NOTE];

export type CardOrigin = (typeof CARD_ORIGIN)[keyof typeof CARD_ORIGIN];

export type AnchorWorld = (typeof ANCHOR_WORLD)[keyof typeof ANCHOR_WORLD];

export interface CardOption {
  id: string;
  label: string;
}

export type AnswerValue = boolean | string | string[];

export type QuizCard = z.infer<typeof quizCardSchema>;

export type Reveal = z.infer<typeof revealSchema>;

export type GuessClue = NonNullable<QuizCard['guess']>;

export type SongReveal = NonNullable<Reveal['song']>;

export type Impact = NonNullable<SongReveal['impact']>;

export type GuessRequest = z.infer<typeof guessRequestSchema>;

export type GuessResponse = z.infer<typeof guessResponseSchema>;

export type QuizTrackListItem = z.infer<typeof quizTrackListItemSchema>;

export type GenerateQuizRequest = z.infer<typeof generateQuizRequestSchema>;

export type GenerateQuizResponse = z.infer<typeof generateQuizResponseSchema>;

export type AnswerRequest = z.infer<typeof answerRequestSchema>;

export type QuizSummaryResponse = z.infer<typeof quizSummaryResponseSchema>;
