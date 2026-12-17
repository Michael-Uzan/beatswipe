import {
  API_ERROR_CODE,
  type ImportedVideo,
  type ImportPlaylistResponse,
  PLAYLIST_SOURCE,
} from '@beatswipe/shared';

import { AppError } from '../app/AppError';
import { API_ERROR_MESSAGE } from '../consts/apiError.consts';
import { HTTP_STATUS } from '../consts/http.consts';
import { YOUTUBE_ERROR_KIND } from '../consts/youtube.consts';
import { YoutubeError } from '../sources/youtube/YoutubeError';
import type { ImportDeps } from '../types/import.types';
import type { PlaylistVideo, PlaylistVideos } from '../types/youtube.types';
import { parsePlaylistUrl } from './parsePlaylistUrl';
import { parseVideoTitle } from './parseVideoTitle';

function toImportedVideo(video: PlaylistVideo): ImportedVideo {
  const parsed = parseVideoTitle(video);

  return {
    position: video.position,
    videoId: video.videoId,
    rawTitle: video.title,
    channelTitle: video.channelTitle,
    durationSec: video.durationSec,
    ...parsed,
  };
}

function toAppError(error: unknown): unknown {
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

  return new AppError(API_ERROR_CODE.upstream, HTTP_STATUS.badGateway, API_ERROR_MESSAGE.upstream, {
    cause: error,
    logDetail: error.message,
  });
}

export async function importPlaylist(
  url: string,
  deps: ImportDeps,
): Promise<ImportPlaylistResponse> {
  const playlistId = parsePlaylistUrl(url);
  if (!playlistId) {
    throw new AppError(
      API_ERROR_CODE.validation,
      HTTP_STATUS.badRequest,
      API_ERROR_MESSAGE.invalidPlaylistUrl,
    );
  }
  let fetched: PlaylistVideos;
  try {
    fetched = await deps.youtube.getPlaylistVideos(playlistId);
  } catch (error) {
    throw toAppError(error);
  }
  const videos = fetched.videos.map(toImportedVideo);

  return {
    source: PLAYLIST_SOURCE.youtube,
    sourceId: playlistId,
    videos,
    unavailable: fetched.unavailableIds,
  };
}
