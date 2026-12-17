import { describe, expect, it } from 'vitest';

import { stripFeaturing, stripTitleNoise } from './stripTitleNoise';

describe('stripTitleNoise', () => {
  it.each([
    ['Song (Official Video)', 'Song'],
    ['Song [Official Music Video]', 'Song'],
    ['Song (Official HD Video)', 'Song'],
    ['Song (Official Audio)', 'Song'],
    ['Song (Official Lyric Video)', 'Song'],
    ['Song (Lyrics)', 'Song'],
    ['Song [HD]', 'Song'],
    ['Song [HQ]', 'Song'],
    ['Song (4K)', 'Song'],
    ['Song (Official Visualizer)', 'Song'],
    ['Song (Remastered 2009)', 'Song'],
    ['Song (2011 Remaster)', 'Song'],
    ['Song (Live at Wembley 1986)', 'Song'],
    ['Song (MTV Unplugged)', 'Song'],
    ['Song (Explicit)', 'Song'],
    ['Song (feat. Someone)', 'Song'],
    ['Song [M/V]', 'Song'],
    ['Song (Clean Version)', 'Song'],
  ])('strips %j', (input, expected) => {
    expect(stripTitleNoise(input)).toBe(expected);
  });

  it('strips "- Remastered 2009" and "- 2011 Remaster" suffixes', () => {
    expect(stripTitleNoise('Song - Remastered 2009')).toBe('Song');
    expect(stripTitleNoise('Song - 2011 Remaster')).toBe('Song');
  });

  it('strips a "- Live at …" suffix but keeps the artist dash', () => {
    expect(stripTitleNoise('Oasis - Wonderwall - Live at Knebworth')).toBe('Oasis - Wonderwall');
  });

  it('keeps a pipe segment that is not noise, so it can act as a separator', () => {
    expect(stripTitleNoise('BERA | IF I NEED TO BEG | Starring Alane Dias')).toBe(
      'BERA | IF I NEED TO BEG',
    );
  });

  it('drops symbols like a music note', () => {
    expect(stripTitleNoise('♪ Limp bizkit - Take a look around ★')).toBe(
      'Limp bizkit - Take a look around',
    );
  });

  it('strips a noise pipe tail and hashtags', () => {
    expect(stripTitleNoise('A - B | Official Video')).toBe('A - B');
    expect(stripTitleNoise('A - B #tag #other')).toBe('A - B');
  });

  it('strips "(2011 Remaster)" but keeps "(Don\'t Fear) The Reaper"', () => {
    expect(stripTitleNoise("(Don't Fear) The Reaper (2011 Remaster)")).toBe(
      "(Don't Fear) The Reaper",
    );
  });

  it('keeps brackets that are part of the song name', () => {
    expect(stripTitleNoise('Running Up That Hill (A Deal With God)')).toBe(
      'Running Up That Hill (A Deal With God)',
    );
    expect(stripTitleNoise("All Too Well (Taylor's Version)")).toBe(
      "All Too Well (Taylor's Version)",
    );
  });

  it('does not treat words that merely contain a keyword as noise', () => {
    expect(stripTitleNoise('Video Killed The Radio Star (Cleaner Mix)')).toBe(
      'Video Killed The Radio Star (Cleaner Mix)',
    );
  });
});

describe('stripTitleNoise brackets', () => {
  it('drops a (with X) credit but keeps "With" inside a real title', () => {
    expect(stripTitleNoise('Burning Down (with Joe Jonas)')).toBe('Burning Down');
    expect(stripTitleNoise('Running Up That Hill (A Deal With God)')).toBe(
      'Running Up That Hill (A Deal With God)',
    );
  });
});

describe('stripFeaturing', () => {
  it('drops ft., feat. and featuring clauses to the end', () => {
    expect(stripFeaturing('Despacito ft. Daddy Yankee')).toBe('Despacito');
    expect(stripFeaturing('Snoop Dogg feat. Pharrell')).toBe('Snoop Dogg');
    expect(stripFeaturing('Levitating Featuring DaBaby')).toBe('Levitating');
  });

  it('leaves words that only contain "ft" alone', () => {
    expect(stripFeaturing('Left Hand Free')).toBe('Left Hand Free');
  });

  it('does not cut at a + inside brackets', () => {
    expect(stripFeaturing('MONTAGEM XONADA (Brazilian Funk + Phonk)')).toBe(
      'MONTAGEM XONADA (Brazilian Funk + Phonk)',
    );
  });
});
