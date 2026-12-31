import { describe, expect, it } from 'vitest';

import { articleReleaseYear } from './articleReleaseYear';

describe('articleReleaseYear', () => {
  it.each([
    ['It was issued as a single by Epic Records on November 24, 1997, and more.', 1997],
    ['It was originally a demo in 1997. It was serviced to radio on January 18, 2000.', 2000],
    ['A song by Dave, released on 23 October 2025 through Neighbourhood.', 2025],
    ['"Pride and Joy" is a song released in late 1983 by Epic Records.', 1983],
    ['"One More Time" is a song released in November 2000 by Virgin.', 2000],
    ['"Bad to the Bone" is a song released as a single in 1982.', 1982],
  ])('reads the release sentence: %s', (article, year) => {
    expect(articleReleaseYear(article)).toBe(year);
  });

  it('skips a later single: the album had the song first', () => {
    expect(
      articleReleaseYear('It was released in October 2000 as the third single from the album.'),
    ).toBeNull();
    expect(
      articleReleaseYear('It was released as the fourth and final single on February 22, 2013.'),
    ).toBeNull();
  });

  it('a later single is not replaced by its physical release', () => {
    const article =
      'It was released in October 2000 as the third single. It was released physically on February 19, 2001.';

    expect(articleReleaseYear(article)).toBeNull();
  });

  it('"third studio album" is not a later single', () => {
    const article = 'Released on July 17, 2001, as the lead single from their third studio album.';

    expect(articleReleaseYear(article)).toBe(2001);
  });

  it('ignores years that are not a release date', () => {
    expect(
      articleReleaseYear('Written in 1976. Released on their album Cloud Nine (2016).'),
    ).toBeNull();
    expect(articleReleaseYear('')).toBeNull();
  });
});
