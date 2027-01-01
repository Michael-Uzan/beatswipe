import type { ImportedVideo, VideoMatch } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { markDuplicates } from './markDuplicates';

const track = {
  isrc: 'USDJ20200650',
  deezerId: 1,
  artist: 'Johnny Cash',
  title: 'Hurt',
  durationSec: 216,
};

function video(videoId: string, position: number, match: Partial<VideoMatch> = {}): ImportedVideo {
  return {
    position,
    videoId,
    rawTitle: 'Johnny Cash - Hurt',
    channelTitle: 'ch',
    durationSec: 216,
    viewCount: null,
    artist: 'Johnny Cash',
    title: 'Hurt',
    releaseYear: null,
    rule: 'separator',
    match: { status: 'matched', via: 'strict', score: 1, track, ...match },
  };
}

describe('markDuplicates', () => {
  it('marks the second video of the same song as a duplicate', () => {
    const result = markDuplicates([video('official', 1), video('lyrics', 2)]);

    expect(result.map((item) => item.match.status)).toEqual(['matched', 'duplicate']);
    expect(result[1]?.match.track).toEqual(track);
  });

  it('marks the same song on another release as a duplicate', () => {
    const compilation = { ...track, isrc: 'GBUM71029604', deezerId: 2, title: 'Hurt (Remastered)' };
    const result = markDuplicates([
      video('official', 1),
      video('lyrics', 2, { track: compilation }),
    ]);

    expect(result.map((item) => item.match.status)).toEqual(['matched', 'duplicate']);
  });

  it('promotes a duplicate back to matched when its twin is gone', () => {
    const result = markDuplicates([video('lyrics', 2, { status: 'duplicate' })]);

    expect(result[0]?.match.status).toBe('matched');
  });

  it('leaves unmatched videos alone', () => {
    const unmatched = video('x', 1, { status: 'unmatched', via: null, score: null, track: null });

    expect(markDuplicates([unmatched])).toEqual([unmatched]);
  });
});
