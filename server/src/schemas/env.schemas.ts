import { z } from 'zod';

import { NODE_ENV } from '../consts/env.consts';

const mongoUrlPattern = /^mongodb(\+srv)?:\/\//;
const redisUrlPattern = /^rediss?:\/\//;

export const envSchema = z
  .object({
    // `PORT=` in .env arrives as '' and would coerce to 0 (a random port), so treat it as unset.
    PORT: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce.number().int().min(1).max(65535).default(4000),
    ),
    NODE_ENV: z.enum(Object.values(NODE_ENV)).default(NODE_ENV.development),
    MONGO_URL: z.string().regex(mongoUrlPattern),
    REDIS_URL: z.string().regex(redisUrlPattern),
    YOUTUBE_API_KEY: z.string().trim().min(1),
    // Optional: without it the BPM/key source is skipped.
    GETSONGBPM_API_KEY: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value ? value : null)),
  })
  .transform((raw) => ({
    nodeEnv: raw.NODE_ENV,
    port: raw.PORT,
    mongoUrl: raw.MONGO_URL,
    redisUrl: raw.REDIS_URL,
    youtubeApiKey: raw.YOUTUBE_API_KEY,
    getsongbpmApiKey: raw.GETSONGBPM_API_KEY,
  }));
