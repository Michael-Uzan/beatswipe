import {
  API_ERROR_CODE,
  type ManualMatchRequest,
  type ManualMatchResponse,
  MATCH_STATUS,
  MATCH_VIA,
  type VideoMatch,
} from '@beatswipe/shared';

import { AppError } from '../app/AppError';
import { API_ERROR_MESSAGE } from '../consts/apiError.consts';
import { HTTP_STATUS } from '../consts/http.consts';
import { DeezerError } from '../sources/deezer/DeezerError';
import type { ImportDeps } from '../types/import.types';
import type { TrackMatch } from '../types/match.types';
import type { StoredPlaylist } from '../types/store.types';
import { toImportResponse } from './importPlaylist';
import { deezerDownError } from './importErrors';
import { markDuplicates } from './markDuplicates';
import { matchTrack } from './matchTrack';
import { toTrackRecord } from './toTrackRecord';

function notFound(
  code: typeof API_ERROR_CODE.playlistNotFound | typeof API_ERROR_CODE.videoNotFound,
) {
  const message =
    code === API_ERROR_CODE.videoNotFound
      ? API_ERROR_MESSAGE.videoNotFound
      : API_ERROR_MESSAGE.playlistNotFound;

  return new AppError(code, HTTP_STATUS.notFound, message);
}

async function findTrack(
  wanted: { artist: string; title: string; durationSec: number },
  deps: ImportDeps,
): Promise<TrackMatch> {
  let found: TrackMatch | null;
  try {
    // No swap: the user typed artist and title into separate fields. minScore still guards typos.
    found = await matchTrack(wanted, deps.deezer, { allowSwap: false });
  } catch (error) {
    throw error instanceof DeezerError
      ? deezerDownError('manual Deezer lookup failed', error)
      : error;
  }
  if (!found) {
    throw new AppError(
      API_ERROR_CODE.noMatch,
      HTTP_STATUS.unprocessableEntity,
      API_ERROR_MESSAGE.noMatch,
    );
  }

  return found;
}

// Saves one video's match, then re-marks duplicates, video by video, on the fresh list.
async function saveMatch(
  deps: ImportDeps,
  playlistId: string,
  videoId: string,
  match: VideoMatch,
): Promise<StoredPlaylist> {
  let stored = await deps.playlists.setVideoMatch(playlistId, videoId, match);
  if (!stored) {
    throw notFound(API_ERROR_CODE.videoNotFound);
  }
  const before = stored.videos;
  const marked = markDuplicates(before);
  for (const [i, item] of marked.entries()) {
    if (item.match.status !== before[i]?.match.status) {
      stored = (await deps.playlists.setVideoMatch(playlistId, item.videoId, item.match)) ?? stored;
    }
  }

  return stored;
}

export async function manualMatch(
  playlistId: string,
  request: ManualMatchRequest,
  deps: ImportDeps,
): Promise<ManualMatchResponse> {
  const playlist = await deps.playlists.findById(playlistId);
  if (!playlist) {
    throw notFound(API_ERROR_CODE.playlistNotFound);
  }
  const video = playlist.videos.find((item) => item.videoId === request.videoId);
  if (!video) {
    throw notFound(API_ERROR_CODE.videoNotFound);
  }
  const found = await findTrack({ ...request, durationSec: video.durationSec }, deps);
  const { isrc, deezerId, artist, title, durationSec } = found.track;
  const match: VideoMatch = {
    status: MATCH_STATUS.matched,
    via: MATCH_VIA.manual,
    score: found.score,
    track: { isrc, deezerId, artist, title, durationSec },
  };
  await deps.tracks.upsertMany([toTrackRecord(found.track, deps.now())]);
  const stored = await saveMatch(deps, playlist.id, video.videoId, match);
  const { summary } = toImportResponse(stored);
  const updated = stored.videos.find((item) => item.videoId === video.videoId) ?? video;

  return { video: updated, summary };
}
