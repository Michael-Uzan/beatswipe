import { API_ERROR_CODE, type ApiErrorBody } from '@beatswipe/shared';
import type { NextFunction, Request, Response } from 'express';

import { API_ERROR_MESSAGE } from '../consts/apiError.consts';
import { HTTP_STATUS } from '../consts/http.consts';
import type { ClientHttpError } from '../types/app.types';
import { describeError } from '../utils/errors.utils';
import { AppError } from './AppError';

function isJsonParseError(error: unknown): boolean {
  return error instanceof SyntaxError && 'type' in error && error.type === 'entity.parse.failed';
}

// body-parser throws http-errors with `expose: true` for client faults (413 too large, 415 charset…).
function isClientHttpError(error: unknown): error is ClientHttpError {
  if (!(error instanceof Error) || !('status' in error) || !('expose' in error)) {
    return false;
  }
  const { status, expose } = error;
  const isClientStatus =
    typeof status === 'number' &&
    status >= HTTP_STATUS.badRequest &&
    status < HTTP_STATUS.internalServerError;

  return isClientStatus && expose === true;
}

export function notFoundHandler(_req: Request, res: Response): void {
  const body: ApiErrorBody = {
    error: { code: API_ERROR_CODE.notFound, message: API_ERROR_MESSAGE.notFound },
  };
  res.status(HTTP_STATUS.notFound).json(body);
}

// Express spots error middleware by its four parameters.
export function errorHandler(error: unknown, _req: Request, res: Response, next: NextFunction) {
  // Mid-stream failure: too late for a JSON body, Express's default handler closes the socket.
  if (res.headersSent) {
    next(error);

    return;
  }
  if (error instanceof AppError) {
    // A 5xx means something on our side or upstream broke; the client message is generic, so log why.
    if (error.status >= HTTP_STATUS.internalServerError) {
      const logLine = error.logDetail
        ? `${error.message}: ${error.logDetail}`
        : describeError(error);
      console.error(logLine);
    }
    const details = error.details === undefined ? {} : { details: error.details };
    const body: ApiErrorBody = { error: { code: error.code, message: error.message, ...details } };
    res.status(error.status).json(body);

    return;
  }
  if (isJsonParseError(error)) {
    const body: ApiErrorBody = {
      error: { code: API_ERROR_CODE.invalidJson, message: API_ERROR_MESSAGE.invalidJson },
    };
    res.status(HTTP_STATUS.badRequest).json(body);

    return;
  }
  if (isClientHttpError(error)) {
    // body-parser's own text (e.g. "request entity too large"), safe because `expose` is true.
    const body: ApiErrorBody = {
      error: { code: API_ERROR_CODE.badRequest, message: error.message },
    };
    res.status(error.status).json(body);

    return;
  }
  console.error(error);
  const body: ApiErrorBody = {
    error: { code: API_ERROR_CODE.internal, message: API_ERROR_MESSAGE.internal },
  };
  res.status(HTTP_STATUS.internalServerError).json(body);
}
