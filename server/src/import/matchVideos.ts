import {
  type ImportedVideo,
  MATCH_STATUS,
  type MatchedTrack,
  type VideoMatch,
} from '@beatswipe/shared';

import { DeezerError } from '../sources/deezer/DeezerError';
import type { DeezerClient, DeezerTrack } from '../types/deezer.types';
import type { MatchedVideos, ParsedVideo } from '../types/import.types';
import { markDuplicates } from './markDuplicates';
import { matchTrack } from './matchTrack';

interface VideoResult {
  match: VideoMatch;
  track: DeezerTrack | null;
}

function emptyMatch(status: VideoMatch['status']): VideoResult {
  return { match: { status, via: null, score: null, track: null }, track: null };
}

function toMatchedTrack(track: DeezerTrack): MatchedTrack {
  const { isrc, deezerId, artist, title, durationSec } = track;

  return { isrc, deezerId, artist, title, durationSec };
}

async function matchOne(video: ParsedVideo, deezer: DeezerClient): Promise<VideoResult> {
  const wanted = { artist: video.artist, title: video.title, durationSec: video.durationSec };
  try {
    const found = await matchTrack(wanted, deezer, { allowSwap: true });
    if (!found) {
      return emptyMatch(MATCH_STATUS.unmatched);
    }
    const match = {
      status: MATCH_STATUS.matched,
      via: found.via,
      score: found.score,
      track: toMatchedTrack(found.track),
    };

    return { match, track: found.track };
  } catch (error) {
    if (error instanceof DeezerError) {
      return emptyMatch(MATCH_STATUS.lookupFailed);
    }
    throw error;
  }
}

async function resolveVideo(
  video: ParsedVideo,
  deezer: DeezerClient,
  kept: Map<string, VideoMatch>,
): Promise<{ video: ImportedVideo; track: DeezerTrack | null }> {
  const keptMatch = kept.get(video.videoId);
  const result = keptMatch ? { match: keptMatch, track: null } : await matchOne(video, deezer);

  return { video: { ...video, match: result.match }, track: result.track };
}

// All lookups start at once; the Deezer client's throttle does the spacing.
export async function matchVideos(
  videos: ParsedVideo[],
  deezer: DeezerClient,
  kept: Map<string, VideoMatch>,
): Promise<MatchedVideos> {
  const results = await Promise.all(videos.map((video) => resolveVideo(video, deezer, kept)));
  const imported = results.map((result) => result.video);
  const tracks = results.flatMap((result) => (result.track ? [result.track] : []));

  return { videos: markDuplicates(imported), tracks };
}
