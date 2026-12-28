import { z } from 'zod';

import { ANCHOR_WORLD, CARD_FORMAT, CARD_ORIGIN, TOPIC } from '../consts/quiz.consts';

const cardOptionSchema = z.object({ id: z.string().min(1), label: z.string().min(1) }).strict();

const answerValueSchema = z.union([z.boolean(), z.string().min(1), z.array(z.string().min(1))]);

// Swipe cards have no options; single and multi always do.
export const quizCardSchema = z
  .object({
    id: z.string().min(1),
    format: z.enum(Object.values(CARD_FORMAT)),
    text: z.string().min(1),
    options: z.array(cardOptionSchema).min(2).nullable(),
    trackNumbers: z.array(z.number().int().min(1)),
    topics: z
      .array(z.enum(Object.values(TOPIC)))
      .min(1)
      .max(2),
    origin: z.enum(Object.values(CARD_ORIGIN)),
    anchorWorld: z.enum(Object.values(ANCHOR_WORLD)).nullable(),
  })
  .strict()
  .refine((card) => (card.format === CARD_FORMAT.swipe) === (card.options === null), {
    error: 'swipe cards have no options; single and multi cards need them',
    path: ['options'],
  });

export const quizTrackListItemSchema = z
  .object({ trackNumber: z.number().int().min(1), artist: z.string(), title: z.string() })
  .strict();

export const generateQuizRequestSchema = z.object({ playlistId: z.string().min(1) }).strict();

export const generateQuizResponseSchema = z
  .object({
    quizId: z.string().min(1),
    tracks: z.array(quizTrackListItemSchema),
    cards: z.array(quizCardSchema),
    partial: z.boolean(),
  })
  .strict();

export const answerRequestSchema = z
  .object({ cardId: z.string().min(1), answer: answerValueSchema })
  .strict();

export const revealSchema = z
  .object({
    correct: z.boolean(),
    correctAnswer: answerValueSchema,
    explanation: z.string().min(1),
    didYouKnow: z
      .object({ text: z.string().min(1), sourceUrl: z.string().nullable() })
      .strict()
      .nullable(),
    correctOptionIds: z.array(z.string()).nullable(),
  })
  .strict();

const reviewedCardSchema = z
  .object({
    card: quizCardSchema,
    answer: answerValueSchema.nullable(),
    reveal: revealSchema.nullable(),
  })
  .strict();

export const quizSummaryResponseSchema = z
  .object({
    quizId: z.string().min(1),
    score: z.number().int().min(0),
    total: z.number().int().min(0),
    bestStreak: z.number().int().min(0),
    cards: z.array(reviewedCardSchema),
  })
  .strict();
