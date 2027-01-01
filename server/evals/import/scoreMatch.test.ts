import type { ImportedVideo, VideoMatch } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import type { Label } from './importEval.types';
import { scoreMatch } from './scoreMatch';

const unmatched: VideoMatch = { status: 'unmatched', via: null, score: null, track: null };

function matchedTo(artist: string, title: string, isrc = 'ISRC1'): VideoMatch {
  const track = { isrc, deezerId: 1, artist, title, durationSec: 200 };

  return { status: 'matched', via: 'strict', score: 0.9, track };
}

function row(videoId: string, match: VideoMatch): ImportedVideo {
  return {
    position: 1,
    videoId,
    rawTitle: 'x',
    channelTitle: 'ch',
    durationSec: 200,
    viewCount: null,
    artist: 'a',
    title: 't',
    releaseYear: null,
    rule: 'separator',
    match,
  };
}

function label(videoId: string, artist: string, title: string, extra: Partial<Label> = {}): Label {
  return { videoId, artist, title, releaseYear: null, isSong: true, ...extra };
}

describe('scoreMatch', () => {
  it('counts a remastered title as the right song', () => {
    const score = scoreMatch(
      [
        row('a', matchedTo('Johnny Cash', 'Hurt - Remastered')),
        row('b', matchedTo('Queen', 'Bohemian Rhapsody (Remastered 2011)')),
      ],
      [label('a', 'Johnny Cash', 'Hurt'), label('b', 'Queen', 'Bohemian Rhapsody')],
    );

    expect(score.matchAccuracy).toBe(1);
    expect(score.falseMatchRate).toBe(0);
  });

  it('counts a karaoke match as a false match', () => {
    const score = scoreMatch(
      [row('a', matchedTo('Sing Along Band', 'Hurt (Karaoke Version)'))],
      [label('a', 'Johnny Cash', 'Hurt')],
    );

    expect(score.matchAccuracy).toBe(0);
    expect(score.falseMatchRate).toBe(1);
    expect(score.misses).toHaveLength(1);
  });

  it('matches one artist of a duo label', () => {
    const score = scoreMatch(
      [row('a', matchedTo('Calvin Harris', 'One Kiss (with Dua Lipa)'))],
      [label('a', 'Calvin Harris & Dua Lipa', 'One Kiss')],
    );

    expect(score.matchAccuracy).toBe(1);
  });

  it('acceptIsrcs overrides name comparison', () => {
    const score = scoreMatch(
      [
        row('a', matchedTo('ATC', 'Around the World', 'DEP810000008')),
        row('b', matchedTo('Johnny Cash', 'Hurt', 'WRONG')),
      ],
      [
        label('a', 'ATC', 'All Around The World (La La La)', { acceptIsrcs: ['DEP810000008'] }),
        label('b', 'Johnny Cash', 'Hurt', { acceptIsrcs: ['USDJ20200650'] }),
      ],
    );

    expect(score.matchAccuracy).toBe(0.5);
    expect(score.falseMatchRate).toBe(0.5);
  });

  it('a match for an off-catalog song is a false match', () => {
    const score = scoreMatch(
      [row('a', matchedTo('Johnny Cash', 'Hurt'))],
      [label('a', 'Johnny Cash', 'Hurt', { onDeezer: false })],
    );

    expect(score.songsOnDeezer).toBe(0);
    expect(score.offCatalogMatched).toBe(1);
    expect(score.falseMatchRate).toBe(1);
  });

  it('unmatched songs lower accuracy but not the false-match rate', () => {
    const score = scoreMatch(
      [row('a', matchedTo('Johnny Cash', 'Hurt')), row('b', unmatched)],
      [label('a', 'Johnny Cash', 'Hurt'), label('b', 'Adele', 'Hello')],
    );

    expect(score.matchAccuracy).toBe(0.5);
    expect(score.unmatchedRate).toBe(0.5);
    expect(score.falseMatchRate).toBe(0);
    expect(score.byVia.strict).toEqual({ count: 1, correct: 1 });
  });

  it('ignores non-songs and counts a duplicate as a match', () => {
    const duplicate = { ...matchedTo('Johnny Cash', 'Hurt'), status: 'duplicate' as const };
    const score = scoreMatch(
      [row('a', duplicate), row('b', unmatched)],
      [label('a', 'Johnny Cash', 'Hurt'), label('b', 'Podcast', 'Episode 1', { isSong: false })],
    );

    expect(score.songsOnDeezer).toBe(1);
    expect(score.matchAccuracy).toBe(1);
  });
});
