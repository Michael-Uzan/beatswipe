import { z } from 'zod';

import {
  ANCHOR_WORLD,
  CARD_FORMAT,
  CARD_ORIGIN,
  GUESS_STATUS,
  REVEAL_NOTE,
  TOPIC,
} from '../consts/quiz.consts';

const cardOptionSchema = z.object({ id: z.string().min(1), label: z.string().min(1) }).strict();

const answerValueSchema = z.union([z.boolean(), z.string().min(1), z.array(z.string().min(1))]);

const guessClueSchema = z
  .object({
    triesLeft: z.number().int().min(1),
    blanks: z.string().min(1),
    clip: z.union([z.literal(1), z.literal(2)]),
  })
  .strict();

// Swipe and guess cards have no options; single and multi always do.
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
    guess: guessClueSchema.nullable(),
  })
  .strict()
  .refine(
    (card) =>
      (card.format === CARD_FORMAT.swipe || card.format === CARD_FORMAT.guess) ===
      (card.options === null),
    {
      error: 'swipe and guess cards have no options; single and multi cards need them',
      path: ['options'],
    },
  )
  .refine((card) => (card.format === CARD_FORMAT.guess) === (card.guess !== null), {
    error: 'only guess cards have a clue, and they need one',
    path: ['guess'],
  });

export const quizTrackListItemSchema = z
  .object({ trackNumber: z.number().int().min(1), artist: z.string(), title: z.string() })
  .strict();

export const generateQuizRequestSchema = z.object({ playlistId: z.string().min(1) }).strict();

export const generateQuizResponseSchema = z
  .object({
    quizId: z.string().min(1),
    cards: z.array(quizCardSchema),
    partial: z.boolean(),
  })
  .strict();

export const answerRequestSchema = z
  .object({ cardId: z.string().min(1), answer: answerValueSchema })
  .strict();

const impactSchema = z
  .object({ text: z.string().min(1), sourceUrl: z.string().nullable() })
  .strict();

const songRevealSchema = z
  .object({
    title: z.string().min(1),
    artist: z.string().min(1),
    year: z.number().int().nullable(),
    album: z.string().nullable(),
    imageUrl: z.string().nullable(),
    chorus: z.array(z.string()).nullable(),
    impact: impactSchema.nullable(),
    // null = failed
    solvedOnTry: z.number().int().min(1).nullable(),
  })
  .strict();

export const revealSchema = z
  .object({
    correct: z.boolean(),
    correctAnswer: answerValueSchema,
    explanation: z.string().min(1),
    didYouKnow: z
      .object({
        text: z.string().min(1),
        sourceUrl: z.string().nullable(),
        kind: z.enum(Object.values(REVEAL_NOTE)),
      })
      .strict()
      .nullable(),
    correctOptionIds: z.array(z.string()).nullable(),
    song: songRevealSchema.nullable(),
  })
  .strict();

export const guessRequestSchema = z
  .object({ cardId: z.string().min(1), guess: z.string().trim().min(1).max(200).nullable() })
  .strict();

export const guessResponseSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal(GUESS_STATUS.tryAgain), clue: guessClueSchema }).strict(),
  z.object({ status: z.literal(GUESS_STATUS.done), reveal: revealSchema }).strict(),
]);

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
    // null until every card is answered
    tracks: z.array(quizTrackListItemSchema).nullable(),
  })
  .strict();
