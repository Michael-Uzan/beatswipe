import { describe, expect, it } from 'vitest';

import type { Recording } from './importEval.types';
import { replayFetch } from './replayFetch';

const recording: Recording = {
  playlistId: 'PL1',
  recordedAt: '2026-12-17T00:00:00.000Z',
  playlistItems: { items: ['playlist body'] },
  videos: { items: ['videos body'] },
};

describe('replayFetch', () => {
  it('serves the recorded body for each endpoint', async () => {
    const fetch = replayFetch(recording);
    const items = await fetch('https://www.googleapis.com/youtube/v3/playlistItems?key=x');
    const videos = await fetch('https://www.googleapis.com/youtube/v3/videos?id=a');

    expect(await items.json()).toEqual(recording.playlistItems);
    expect(await videos.json()).toEqual(recording.videos);
  });

  it('404s an unknown path', async () => {
    const response = await replayFetch(recording)('https://www.googleapis.com/youtube/v3/other');

    expect(response.status).toBe(404);
  });
});
