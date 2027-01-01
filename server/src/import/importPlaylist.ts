import {
  type ImportedVideo,
  type ImportPlaylistResponse,
  MATCH_STATUS,
  MATCH_VIA,
  PLAYLIST_SOURCE,
  type VideoMatch,
} from '@beatswipe/shared';

import type { ImportDeps, ParsedVideo } from '../types/import.types';
import type { StoredPlaylist } from '../types/store.types';
import type { PlaylistVideo, PlaylistVideos } from '../types/youtube.types';
import { deezerDownError, invalidUrlError, youtubeToAppError } from './importErrors';
import { markDuplicates } from './markDuplicates';
import { matchVideos } from './matchVideos';
import { parsePlaylistUrl } from './parsePlaylistUrl';
import { parseVideoTitle } from './parseVideoTitle';
import { summarizeMatches } from './summarizeMatches';
import { toTrackRecord } from './toTrackRecord';

function toParsedVideo(video: PlaylistVideo): ParsedVideo {
  const parsed = parseVideoTitle(video);

  return {
    position: video.position,
    videoId: video.videoId,
    rawTitle: video.title,
    channelTitle: video.channelTitle,
    durationSec: video.durationSec,
    viewCount: video.viewCount,
    ...parsed,
  };
}

// Manual fixes outlive re-imports: those videos are never searched again.
function keptManualMatches(existing: StoredPlaylist | null): Map<string, VideoMatch> {
  const manual = (existing?.videos ?? []).filter((video) => video.match.via === MATCH_VIA.manual);

  return new Map(manual.map((video) => [video.videoId, video.match]));
}

function previousMatches(existing: StoredPlaylist | null): Map<string, VideoMatch> {
  const videos = existing?.videos ?? [];

  return new Map(videos.map((video) => [video.videoId, video.match]));
}

// Re-read just before saving: a manual fix made while Deezer was searching must survive.
function withLatestManual(
  videos: ImportedVideo[],
  manual: Map<string, VideoMatch>,
): ImportedVideo[] {
  const updated = videos.map((video) => {
    const match = manual.get(video.videoId);

    return match ? { ...video, match } : video;
  });

  return markDuplicates(updated);
}

function everySearchFailed(videos: ImportedVideo[], kept: Map<string, VideoMatch>): boolean {
  const searched = videos.filter((video) => !kept.has(video.videoId));

  return (
    searched.length > 0 &&
    searched.every((video) => video.match.status === MATCH_STATUS.lookupFailed)
  );
}

export function toImportResponse(playlist: StoredPlaylist): ImportPlaylistResponse {
  const response = {
    playlistId: playlist.id,
    source: playlist.source,
    sourceId: playlist.sourceId,
    videos: playlist.videos,
    unavailable: playlist.unavailable,
    summary: summarizeMatches(playlist.videos),
  };

  return response;
}

async function fetchPlaylist(deps: ImportDeps, playlistId: string): Promise<PlaylistVideos> {
  try {
    return await deps.youtube.getPlaylistVideos(playlistId);
  } catch (error) {
    throw youtubeToAppError(error);
  }
}

export async function importPlaylist(
  url: string,
  deps: ImportDeps,
): Promise<ImportPlaylistResponse> {
  const playlistId = parsePlaylistUrl(url);
  if (!playlistId) {
    throw invalidUrlError();
  }
  const fetched = await fetchPlaylist(deps, playlistId);
  const existing = await deps.playlists.findBySource(PLAYLIST_SOURCE.youtube, playlistId);
  const kept = keptManualMatches(existing);
  const parsed = fetched.videos.map(toParsedVideo);
  const { videos, tracks } = await matchVideos(parsed, deps, kept, previousMatches(existing));
  if (everySearchFailed(videos, kept)) {
    throw deezerDownError(`every Deezer lookup failed (${videos.length} videos)`);
  }
  const latest = await deps.playlists.findBySource(PLAYLIST_SOURCE.youtube, playlistId);
  const merged = withLatestManual(videos, keptManualMatches(latest));
  const now = deps.now();
  await deps.tracks.upsertMany(tracks.map((track) => toTrackRecord(track, now)));
  const stored = await deps.playlists.upsert({
    source: PLAYLIST_SOURCE.youtube,
    sourceId: playlistId,
    importedAt: now,
    videos: merged,
    unavailable: fetched.unavailableIds,
  });

  return toImportResponse(stored);
}
