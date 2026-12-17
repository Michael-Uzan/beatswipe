import { z } from 'zod';

import { API_ERROR_CODE } from '../consts/apiError.consts';

export const apiErrorBodySchema = z
  .object({
    error: z
      .object({
        code: z.enum(Object.values(API_ERROR_CODE)),
        message: z.string(),
        details: z.unknown().optional(),
      })
      .strict(),
  })
  .strict();
