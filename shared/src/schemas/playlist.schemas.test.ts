import { describe, expect, it } from 'vitest';

import { importPlaylistRequestSchema, importPlaylistResponseSchema } from './playlist.schemas';

const track = {
  isrc: 'USDJ20200650',
  deezerId: 128846783,
  artist: 'Johnny Cash',
  title: 'Hurt',
  durationSec: 216,
};

const matched = { status: 'matched', via: 'strict', score: 0.98, track };
const unmatched = { status: 'unmatched', via: null, score: null, track: null };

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
  match: matched,
};

const summary = { videos: 1, matched: 1, unmatched: 0, duplicates: 0, lookupFailed: 0 };

function response(videos: unknown[]) {
  return {
    playlistId: 'pl1',
    source: 'youtube',
    sourceId: 'PL1',
    videos,
    unavailable: [],
    summary,
  };
}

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
    const body = { ...response([video]), unavailable: ['gone'] };

    expect(importPlaylistResponseSchema.safeParse(body).success).toBe(true);
  });

  it('response schema rejects a video with no artist', () => {
    const { artist: _artist, ...withoutArtist } = video;

    expect(importPlaylistResponseSchema.safeParse(response([withoutArtist])).success).toBe(false);
  });

  it('a matched video must carry its track', () => {
    const noTrack = { ...video, match: { ...matched, track: null } };

    expect(importPlaylistResponseSchema.safeParse(response([noTrack])).success).toBe(false);
  });

  it('an unmatched video must not carry a track', () => {
    const strayTrack = { ...video, match: { ...unmatched, track } };
    const clean = { ...video, match: unmatched };

    expect(importPlaylistResponseSchema.safeParse(response([strayTrack])).success).toBe(false);
    expect(importPlaylistResponseSchema.safeParse(response([clean])).success).toBe(true);
  });

  it('response needs playlistId and summary', () => {
    const { playlistId: _id, ...noId } = response([video]);
    const { summary: _summary, ...noSummary } = response([video]);

    expect(importPlaylistResponseSchema.safeParse(noId).success).toBe(false);
    expect(importPlaylistResponseSchema.safeParse(noSummary).success).toBe(false);
  });

  it('still loads a video stored without a view count, as unknown', () => {
    const parsed = importPlaylistResponseSchema.parse(response([video]));

    expect(parsed.videos[0]?.viewCount).toBeNull();
  });
});
