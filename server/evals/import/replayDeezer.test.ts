import { describe, expect, it } from 'vitest';

import { replayDeezer } from './replayDeezer';

function urlFor(query: string): string {
  return `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=10`;
}

describe('replayDeezer', () => {
  it('serves the recorded body for a known query', async () => {
    const replay = replayDeezer({ 'Johnny Cash Hurt': { data: [], total: 0 } });
    const response = await replay.fetch(urlFor('Johnny Cash Hurt'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: [], total: 0 });
    expect(replay.missing).toEqual([]);
  });

  it('lists an unknown query as missing, once', async () => {
    const replay = replayDeezer({});
    const first = await replay.fetch(urlFor('Adele Hello'));
    await replay.fetch(urlFor('Adele Hello'));

    expect(first.status).toBe(503);
    expect(replay.missing).toEqual(['Adele Hello']);
  });
});
