import { API_ERROR_CODE } from '@beatswipe/shared';

import { AppError } from '../app/AppError';
import { API_ERROR_MESSAGE } from '../consts/apiError.consts';
import { HTTP_STATUS } from '../consts/http.consts';
import { YOUTUBE_ERROR_KIND } from '../consts/youtube.consts';
import { YoutubeError } from '../sources/youtube/YoutubeError';

export function invalidUrlError(): AppError {
  return new AppError(
    API_ERROR_CODE.validation,
    HTTP_STATUS.badRequest,
    API_ERROR_MESSAGE.invalidPlaylistUrl,
  );
}

export function youtubeToAppError(error: unknown): unknown {
  if (!(error instanceof YoutubeError)) {
    return error;
  }
  if (error.kind === YOUTUBE_ERROR_KIND.playlistNotFound) {
    return new AppError(
      API_ERROR_CODE.playlistNotFound,
      HTTP_STATUS.notFound,
      API_ERROR_MESSAGE.playlistNotFound,
    );
  }

  return new AppError(
    API_ERROR_CODE.upstream,
    HTTP_STATUS.badGateway,
    API_ERROR_MESSAGE.youtubeUpstream,
    { cause: error, logDetail: error.message },
  );
}

export function deezerDownError(logDetail: string, cause?: unknown): AppError {
  return new AppError(
    API_ERROR_CODE.upstream,
    HTTP_STATUS.badGateway,
    API_ERROR_MESSAGE.deezerUpstream,
    { cause, logDetail },
  );
}
