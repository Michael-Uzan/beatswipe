import { type ImportedVideo, type ImportSummary, MATCH_STATUS } from '@beatswipe/shared';

export function summarizeMatches(videos: ImportedVideo[]): ImportSummary {
  function count(status: ImportedVideo['match']['status']): number {
    return videos.filter((video) => video.match.status === status).length;
  }
  const summary = {
    videos: videos.length,
    matched: count(MATCH_STATUS.matched),
    unmatched: count(MATCH_STATUS.unmatched),
    duplicates: count(MATCH_STATUS.duplicate),
    lookupFailed: count(MATCH_STATUS.lookupFailed),
  };

  return summary;
}
