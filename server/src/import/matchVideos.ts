import {
  type ImportedVideo,
  MATCH_STATUS,
  type MatchedTrack,
  type VideoMatch,
} from '@beatswipe/shared';

import { DeezerError } from '../sources/deezer/DeezerError';
import type { DeezerTrack } from '../types/deezer.types';
import type { MatchedVideos, MatchLookup, ParsedVideo } from '../types/import.types';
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

async function matchOne(video: ParsedVideo, lookup: MatchLookup): Promise<VideoResult> {
  const wanted = { artist: video.artist, title: video.title, durationSec: video.durationSec };
  try {
    const found = await matchTrack(wanted, lookup.deezer, { allowSwap: true });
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
      lookup.onLookupError(error);

      return emptyMatch(MATCH_STATUS.lookupFailed);
    }
    throw error;
  }
}

interface Earlier {
  kept: Map<string, VideoMatch>;
  previous: Map<string, VideoMatch>;
}

// A failed lookup on re-import is no reason to lose a match we already had.
function keepPrevious(result: VideoResult, previous: VideoMatch | undefined): VideoResult {
  const failed = result.match.status === MATCH_STATUS.lookupFailed;
  const hadTrack = previous?.track != null;

  return failed && previous && hadTrack ? { match: previous, track: null } : result;
}

async function resolveVideo(
  video: ParsedVideo,
  lookup: MatchLookup,
  earlier: Earlier,
): Promise<{ video: ImportedVideo; track: DeezerTrack | null }> {
  const keptMatch = earlier.kept.get(video.videoId);
  const result = keptMatch
    ? { match: keptMatch, track: null }
    : keepPrevious(await matchOne(video, lookup), earlier.previous.get(video.videoId));

  return { video: { ...video, match: result.match }, track: result.track };
}

// All lookups start at once; the Deezer client's throttle does the spacing.
export async function matchVideos(
  videos: ParsedVideo[],
  lookup: MatchLookup,
  kept: Map<string, VideoMatch>,
  previous = new Map<string, VideoMatch>(),
): Promise<MatchedVideos> {
  const earlier = { kept, previous };
  const results = await Promise.all(videos.map((video) => resolveVideo(video, lookup, earlier)));
  const imported = results.map((result) => result.video);
  const tracks = results.flatMap((result) => (result.track ? [result.track] : []));

  return { videos: markDuplicates(imported), tracks };
}
