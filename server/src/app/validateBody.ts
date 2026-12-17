import { API_ERROR_CODE, type ApiErrorBody } from '@beatswipe/shared';
import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

import { API_ERROR_MESSAGE } from '../consts/apiError.consts';
import { HTTP_STATUS } from '../consts/http.consts';

// Details carry paths and messages only, never the received values.
export function validateBody(schema: ZodType): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (result.success) {
      req.body = result.data;
      next();

      return;
    }
    const details = result.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    const body: ApiErrorBody = {
      error: { code: API_ERROR_CODE.validation, message: API_ERROR_MESSAGE.validation, details },
    };
    res.status(HTTP_STATUS.badRequest).json(body);
  };
}
