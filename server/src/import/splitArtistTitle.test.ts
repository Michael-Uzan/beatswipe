import { describe, expect, it } from 'vitest';

import { splitArtistTitle } from './splitArtistTitle';

describe('splitArtistTitle', () => {
  it('splits on the first dash only', () => {
    expect(splitArtistTitle('Pink Floyd - Another Brick - Part 2', 'x')).toEqual({
      artist: 'Pink Floyd',
      title: 'Another Brick - Part 2',
      rule: 'separator',
    });
  });

  it('swaps when the right side is the channel artist', () => {
    expect(splitArtistTitle('Numb - Linkin Park', 'Linkin Park')).toEqual({
      artist: 'Linkin Park',
      title: 'Numb',
      rule: 'separator',
    });
  });

  it('does not swap when both sides match the channel', () => {
    expect(splitArtistTitle('Queen - Queen', 'Queen')).toMatchObject({ title: 'Queen' });
  });

  it('splits on en dash and em dash', () => {
    expect(splitArtistTitle('Queen – Bohemian Rhapsody', 'x')).toMatchObject({ artist: 'Queen' });
    expect(splitArtistTitle('Kate Bush — Cloudbusting', 'x')).toMatchObject({
      title: 'Cloudbusting',
    });
  });

  it('does not split a hyphen without spaces', () => {
    expect(splitArtistTitle('a-ha', 'x')).toBeNull();
  });

  it('reads a curly-quoted title', () => {
    expect(splitArtistTitle('Lizzo “Good As Hell”', 'x')).toEqual({
      artist: 'Lizzo',
      title: 'Good As Hell',
      rule: 'quoted',
    });
  });

  it('uses the channel artist when nothing precedes the quotes', () => {
    expect(splitArtistTitle('"Hurt"', 'Johnny Cash')).toMatchObject({ artist: 'Johnny Cash' });
  });

  it('strips ft. from each side after splitting', () => {
    expect(splitArtistTitle("Snoop Dogg ft. Pharrell - Drop It Like It's Hot", 'x')).toEqual({
      artist: 'Snoop Dogg',
      title: "Drop It Like It's Hot",
      rule: 'separator',
    });
  });

  it('returns null with no separator or quotes', () => {
    expect(splitArtistTitle('Hurt', 'Johnny Cash')).toBeNull();
  });

  it('uses a pipe as the separator when there is no dash', () => {
    expect(splitArtistTitle('BERA | IF I NEED TO BEG', 'Bera')).toEqual({
      artist: 'BERA',
      title: 'IF I NEED TO BEG',
      rule: 'separator',
    });
  });

  it('cuts a leftover pipe tail off the title when a dash already split it', () => {
    expect(splitArtistTitle('Queen - Somebody To Love | Live Aid', 'x')).toMatchObject({
      title: 'Somebody To Love',
    });
  });

  it('strips one pair of wrapping quotes from the title', () => {
    expect(splitArtistTitle('OZZY OSBOURNE - “Dreamer”', 'x')).toMatchObject({
      title: 'Dreamer',
    });
  });

  it('keeps apostrophes inside a title that is not quoted', () => {
    expect(splitArtistTitle("Guns N' Roses - Sweet Child O' Mine", 'x')).toMatchObject({
      title: "Sweet Child O' Mine",
    });
  });
});
