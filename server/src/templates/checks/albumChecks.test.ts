import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { contextOf, quizTrack } from './checks.fixtures';
import { artistMost, sameAlbum, titleTrack } from './albumChecks';

describe('album checks', () => {
  it('same album is one-way', () => {
    const tracks = [
      quizTrack(1, { album: 'Night Drive', artist: 'Lumen' }),
      quizTrack(2, { album: 'Night Drive (Deluxe)', artist: 'Lumen' }),
      quizTrack(3, { album: 'Day Walk', artist: 'Lumen' }),
    ];
    const findings = sameAlbum(contextOf(tracks));

    expect(findings.map((finding) => finding.trackNumbers)).toEqual([[1, 2]]);
    expect(
      findings.every(
        (finding) => finding.answer.format === CARD_FORMAT.swipe && finding.answer.truth,
      ),
    ).toBe(true);
  });

  it('two artists with a "Greatest Hits" album are not on the same album', () => {
    const tracks = [
      quizTrack(1, { album: 'Greatest Hits', artist: 'Lumen' }),
      quizTrack(2, { album: 'Greatest Hits', artist: 'Other Band' }),
    ];

    expect(sameAlbum(contextOf(tracks))).toEqual([]);
  });

  it('title track compares normalized titles', () => {
    const tracks = [
      quizTrack(1, { title: 'Night Drive - Remastered', album: 'Night Drive (25th Anniversary)' }),
      quizTrack(2, { title: 'Day Walk', album: 'Night Drive' }),
    ];

    expect(titleTrack(contextOf(tracks)).map((finding) => finding.trackNumbers)).toEqual([[1]]);
  });

  it('artist most needs a unique top artist with 2+ songs', () => {
    const tied = ['Ann', 'Ann', 'Bo', 'Bo', 'Cy', 'Dee'].map((artist, index) =>
      quizTrack(index + 1, { artist }),
    );
    const lonely = ['Ann', 'Bo', 'Cy', 'Dee'].map((artist, index) =>
      quizTrack(index + 1, { artist }),
    );

    expect(artistMost(contextOf(tied))).toEqual([]);
    expect(artistMost(contextOf(lonely))).toEqual([]);
  });

  it('artist most counts featured credits under the main artist', () => {
    const artists = ['Ann', 'Ann feat. Bo', 'Bo', 'Cy', 'Dee'];
    const [finding] = artistMost(
      contextOf(artists.map((artist, index) => quizTrack(index + 1, { artist }))),
    );
    if (finding?.answer.format !== CARD_FORMAT.single) {
      throw new Error('expected a single-choice finding');
    }
    const { options, correctId } = finding.answer;

    expect(options.find((option) => option.id === correctId)?.label).toBe('Ann');
    expect(new Set(options.map((option) => option.label)).size).toBe(4);
    expect(finding.trackNumbers).toEqual([1, 2]);
  });
});
