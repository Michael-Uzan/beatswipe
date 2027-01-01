import type { ImportedVideo } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { fakeQuizDeps } from './fakeQuizDeps';
import { quizPlaylist } from './generateQuiz.fixtures';
import { playlistFactsOf } from './playlistFacts';

describe('playlistFactsOf', () => {
  it('keeps the most watched video of a song and drops unknown view counts', async () => {
    const { playlist, records } = quizPlaylist(2);
    const [first, second] = playlist.videos as [ImportedVideo, ImportedVideo];
    const videos = [
      { ...first, viewCount: 500 },
      { ...first, position: 8, videoId: 'vid8', viewCount: 900 },
      { ...first, position: 9, videoId: 'vid9', viewCount: null },
      second,
    ];
    const deps = fakeQuizDeps();
    await deps.enrich.tracks.upsertMany(records);
    const { id } = await deps.enrich.playlists.upsert({ ...playlist, videos });
    const { views } = await playlistFactsOf(id, deps);

    expect([...views]).toEqual([[records[0]?.isrc, 900]]);
  });
});
