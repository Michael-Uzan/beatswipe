import { type ImportedVideo, MATCH_STATUS } from '@beatswipe/shared';

import { ENRICH } from '../config/enrich.config';

// Spec §13: best match score first, then playlist order; the quiz numbers them in playlist order.
export function pickQuizTracks(
  videos: ImportedVideo[],
  max: number = ENRICH.maxQuizTracks,
): ImportedVideo[] {
  const matched = videos.filter((video) => video.match.status === MATCH_STATUS.matched);
  const best = [...matched]
    .sort((a, b) => (b.match.score ?? 0) - (a.match.score ?? 0) || a.position - b.position)
    .slice(0, max);

  return best.sort((a, b) => a.position - b.position);
}
