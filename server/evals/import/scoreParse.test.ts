import type { ImportedVideo } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import type { Label } from './importEval.types';
import { scoreParse } from './scoreParse';

function row(videoId: string, artist: string, title: string, rule: ImportedVideo['rule']) {
  const video: ImportedVideo = {
    position: 1,
    videoId,
    rawTitle: `${artist} - ${title}`,
    channelTitle: 'ch',
    durationSec: 200,
    viewCount: null,
    artist,
    title,
    releaseYear: null,
    rule,
    match: { status: 'unmatched', via: null, score: null, track: null },
  };

  return video;
}

function label(videoId: string, artist: string, title: string, isSong = true): Label {
  return { videoId, artist, title, releaseYear: null, isSong };
}

describe('scoreParse', () => {
  it('counts a case-and-punctuation difference as correct', () => {
    const score = scoreParse(
      [row('a', 'AC/DC', 'Back In Black', 'separator')],
      [label('a', 'ac dc', 'back in black')],
    );

    expect(score.bothCorrect).toBe(1);
  });

  it('excludes non-songs from accuracy', () => {
    const score = scoreParse(
      [row('a', 'X', 'Y', 'separator'), row('b', 'Vlog', 'day 3', 'channelHint')],
      [label('a', 'X', 'Y'), label('b', '', '', false)],
    );

    expect(score.songs).toBe(1);
    expect(score.nonSongs).toBe(1);
    expect(score.bothCorrect).toBe(1);
  });

  it('reports a miss with what we got and what was expected', () => {
    const score = scoreParse(
      [row('a', 'Hurt', 'Johnny Cash', 'separator')],
      [label('a', 'Johnny Cash', 'Hurt')],
    );

    expect(score.artistAccuracy).toBe(0);
    expect(score.misses).toEqual([
      {
        videoId: 'a',
        got: { artist: 'Hurt', title: 'Johnny Cash' },
        expected: { artist: 'Johnny Cash', title: 'Hurt' },
      },
    ]);
  });

  it('groups accuracy by rule', () => {
    const score = scoreParse(
      [row('a', 'X', 'Y', 'topic'), row('b', 'X', 'wrong', 'topic'), row('c', 'P', 'Q', 'quoted')],
      [label('a', 'X', 'Y'), label('b', 'X', 'Z'), label('c', 'P', 'Q')],
    );

    expect(score.byRule.topic).toEqual({ count: 2, bothCorrect: 1 });
    expect(score.byRule.quoted).toEqual({ count: 1, bothCorrect: 1 });
    expect(score.byRule.separator).toEqual({ count: 0, bothCorrect: 0 });
  });

  it('rounds accuracies to three places', () => {
    const score = scoreParse(
      [row('a', 'X', 'Y', 'topic'), row('b', 'X', 'no', 'topic'), row('c', 'X', 'no', 'topic')],
      [label('a', 'X', 'Y'), label('b', 'X', 'Y'), label('c', 'X', 'Y')],
    );

    expect(score.bothCorrect).toBe(0.333);
  });

  it('counts parsed videos that have no label', () => {
    const score = scoreParse([row('a', 'X', 'Y', 'topic')], []);

    expect(score.unlabeled).toBe(1);
    expect(score.songs).toBe(0);
  });

  it('counts a video that is in two playlists once', () => {
    const score = scoreParse(
      [row('a', 'X', 'Y', 'topic'), row('a', 'X', 'Y', 'topic'), row('b', 'X', 'no', 'topic')],
      [label('a', 'X', 'Y'), label('b', 'X', 'Y')],
    );

    expect(score.songs).toBe(2);
    expect(score.bothCorrect).toBe(0.5);
  });
});
