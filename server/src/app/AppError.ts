import type { ApiErrorCode } from '@beatswipe/shared';

import type { AppErrorOptions } from '../types/app.types';

// An error whose code, status and message are safe to send to the client as-is.
// `logDetail` is text we built ourselves (never a raw driver/upstream message): logged, never sent.
export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly logDetail: string | undefined;
  readonly details: unknown;

  constructor(code: ApiErrorCode, status: number, message: string, options?: AppErrorOptions) {
    super(message, options);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.logDetail = options?.logDetail;
    this.details = options?.details;
  }
}
