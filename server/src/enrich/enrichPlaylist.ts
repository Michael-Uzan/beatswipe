import { API_ERROR_CODE, type EnrichPlaylistResponse } from '@beatswipe/shared';

import { AppError } from '../app/AppError';
import { API_ERROR_MESSAGE } from '../consts/apiError.consts';
import { HTTP_STATUS } from '../consts/http.consts';
import type { EnrichDeps } from '../types/enrich.types';
import { enrichTrack } from './enrichTrack';
import { pickQuizTracks } from './pickQuizTracks';

// All tracks start at once: each source client's throttle does the spacing.
export async function enrichPlaylist(
  playlistId: string,
  deps: EnrichDeps,
): Promise<EnrichPlaylistResponse> {
  const playlist = await deps.playlists.findById(playlistId);
  if (!playlist) {
    throw new AppError(
      API_ERROR_CODE.playlistNotFound,
      HTTP_STATUS.notFound,
      API_ERROR_MESSAGE.playlistNotFound,
    );
  }
  const picked = pickQuizTracks(playlist.videos);
  const isrcs = picked.flatMap((video) => (video.match.track ? [video.match.track.isrc] : []));
  const records = new Map((await deps.tracks.findMany(isrcs)).map((track) => [track.isrc, track]));
  const known = picked.flatMap((video) => {
    const record = records.get(video.match.track?.isrc ?? '');

    return record ? [{ video, record }] : [];
  });
  const tracks = await Promise.all(
    known.map(async ({ video, record }, i) => {
      const result = await enrichTrack(record, video.releaseYear, deps);
      const summary = {
        trackNumber: i + 1,
        isrc: record.isrc,
        artist: record.artist,
        title: record.title,
        ...result,
      };

      return summary;
    }),
  );

  return { playlistId: playlist.id, tracks };
}
