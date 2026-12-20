import { type ImportedVideo, MATCH_STATUS, type MatchedTrack } from '@beatswipe/shared';

import { baseTitle, normalizeForCompare } from '../utils/text.utils';

// Two videos of one song can land on different releases (album vs compilation), so ISRC alone misses them.
function songKeys(track: MatchedTrack): string[] {
  const song = `${normalizeForCompare(track.artist)}|${baseTitle(track.title)}`;

  return [`isrc:${track.isrc}`, `song:${song}`];
}

// The first video of a song (by playlist position) is `matched`, later ones `duplicate`.
export function markDuplicates(videos: ImportedVideo[]): ImportedVideo[] {
  const seen = new Set<string>();
  const ordered = [...videos].sort((a, b) => a.position - b.position);

  return ordered.map((video) => {
    const { track } = video.match;
    if (!track) {
      return video;
    }
    const keys = songKeys(track);
    const status = keys.some((key) => seen.has(key))
      ? MATCH_STATUS.duplicate
      : MATCH_STATUS.matched;
    for (const key of keys) {
      seen.add(key);
    }

    return { ...video, match: { ...video.match, status } };
  });
}
