import type { ImportedVideo, VideoMatch } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { pickQuizTracks } from './pickQuizTracks';

function video(
  position: number,
  status: VideoMatch['status'],
  score: number | null,
): ImportedVideo {
  const hasTrack = status === 'matched' || status === 'duplicate';
  const track = {
    isrc: `I${position}`,
    deezerId: position,
    artist: 'A',
    title: 'T',
    durationSec: 200,
  };

  return {
    position,
    videoId: `v${position}`,
    rawTitle: 'x',
    channelTitle: 'ch',
    durationSec: 200,
    viewCount: null,
    artist: 'A',
    title: 'T',
    releaseYear: null,
    rule: 'separator',
    match: { status, via: hasTrack ? 'strict' : null, score, track: hasTrack ? track : null },
  };
}

describe('pickQuizTracks', () => {
  it('takes the best matches and keeps playlist order', () => {
    const videos = [video(1, 'matched', 0.8), video(2, 'matched', 1), video(3, 'matched', 0.9)];

    expect(pickQuizTracks(videos, 2).map((item) => item.position)).toEqual([2, 3]);
  });

  it('breaks a score tie by playlist position', () => {
    const videos = [video(1, 'matched', 0.9), video(2, 'matched', 0.9), video(3, 'matched', 0.9)];

    expect(pickQuizTracks(videos, 2).map((item) => item.position)).toEqual([1, 2]);
  });

  it('skips duplicates and unmatched videos', () => {
    const videos = [
      video(1, 'duplicate', 1),
      video(2, 'unmatched', null),
      video(3, 'matched', 0.8),
    ];

    expect(pickQuizTracks(videos).map((item) => item.position)).toEqual([3]);
  });

  it('takes at most 15 by default', () => {
    const videos = Array.from({ length: 20 }, (_, i) => video(i + 1, 'matched', 0.9));

    expect(pickQuizTracks(videos)).toHaveLength(15);
  });
});
