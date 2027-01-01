import { type ImportedVideo, MATCH_STATUS } from '@beatswipe/shared';

import type { PlaylistFacts, QuizDeps } from '../types/quiz.types';

// Every matched song of the playlist, each once, for the whole-playlist fact.
async function lengthsOf(videos: ImportedVideo[], deps: QuizDeps): Promise<number[]> {
  const isrcs = videos.flatMap(({ match }) =>
    match.status === MATCH_STATUS.matched && match.track ? [match.track.isrc] : [],
  );
  const records = await deps.enrich.tracks.findMany([...new Set(isrcs)]);

  return records.map((record) => record.durationSec);
}

// By ISRC. Duplicates count too: the most watched video of a song speaks for it.
function viewsOf(videos: ImportedVideo[]): Map<string, number> {
  const views = new Map<string, number>();
  for (const { match, viewCount } of videos) {
    if (match.track && viewCount !== null) {
      const { isrc } = match.track;
      views.set(isrc, Math.max(viewCount, views.get(isrc) ?? 0));
    }
  }

  return views;
}

export async function playlistFactsOf(playlistId: string, deps: QuizDeps): Promise<PlaylistFacts> {
  const playlist = await deps.enrich.playlists.findById(playlistId);
  const videos = playlist?.videos ?? [];
  const lengthsSec = await lengthsOf(videos, deps);
  const views = viewsOf(videos);

  return { lengthsSec, views };
}
