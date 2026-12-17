import { describe, expect, it } from 'vitest';

import { importPlaylistRequestSchema, importPlaylistResponseSchema } from './playlist.schemas';

const video = {
  position: 1,
  videoId: 'abc',
  rawTitle: 'Johnny Cash - Hurt',
  channelTitle: 'JohnnyCashVEVO',
  durationSec: 218,
  artist: 'Johnny Cash',
  title: 'Hurt',
  releaseYear: null,
  rule: 'separator',
};

describe('playlist schemas', () => {
  it('trims the pasted url', () => {
    expect(importPlaylistRequestSchema.parse({ url: '  x  ' })).toEqual({ url: 'x' });
  });

  it('rejects extra keys in the import request', () => {
    expect(importPlaylistRequestSchema.safeParse({ url: 'x', playlistId: 'y' }).success).toBe(
      false,
    );
  });

  it('rejects a whitespace-only url', () => {
    expect(importPlaylistRequestSchema.safeParse({ url: '   ' }).success).toBe(false);
  });

  it('accepts a full import response', () => {
    const body = { source: 'youtube', sourceId: 'PL1', videos: [video], unavailable: ['gone'] };

    expect(importPlaylistResponseSchema.safeParse(body).success).toBe(true);
  });

  it('response schema rejects a video with no artist', () => {
    const { artist: _artist, ...withoutArtist } = video;
    const body = { source: 'youtube', sourceId: 'PL1', videos: [withoutArtist], unavailable: [] };

    expect(importPlaylistResponseSchema.safeParse(body).success).toBe(false);
  });
});
