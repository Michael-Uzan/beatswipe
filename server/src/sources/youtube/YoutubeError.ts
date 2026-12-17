import type { YoutubeErrorKind } from '../../types/youtube.types';

export class YoutubeError extends Error {
  readonly kind: YoutubeErrorKind;

  constructor(kind: YoutubeErrorKind, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'YoutubeError';
    this.kind = kind;
  }
}
