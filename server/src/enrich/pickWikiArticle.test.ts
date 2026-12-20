import { describe, expect, it } from 'vitest';

import {
  hurtPages,
  thrillerPages,
  wikiBody,
  yellowPages,
} from '../sources/wikipedia/wikipedia.fixtures';
import { wikiSearchResponseSchema } from '../sources/wikipedia/wikipedia.schemas';
import { toWikiPages } from '../sources/wikipedia/createWikipediaClient';
import type { WikiPage } from '../types/wikipedia.types';
import { pickWikiArticle, songWikiQuery } from './pickWikiArticle';

function pagesOf(fixture: Parameters<typeof wikiBody>[0]): WikiPage[] {
  return toWikiPages(wikiSearchResponseSchema.parse(wikiBody(fixture)));
}

describe('pickWikiArticle', () => {
  it('picks the song article', () => {
    expect(
      pickWikiArticle({ artist: 'Coldplay', title: 'Yellow' }, pagesOf(yellowPages)),
    ).toMatchObject({
      pageTitle: 'Yellow (Coldplay song)',
      url: 'https://en.wikipedia.org/wiki/Yellow_(Coldplay_song)',
    });
  });

  it('skips the album and the disambiguation page for a title track', () => {
    const picked = pickWikiArticle(
      { artist: 'Michael Jackson', title: 'Thriller' },
      pagesOf(thrillerPages),
    );

    expect(picked?.pageTitle).toBe('Thriller (song)');
  });

  it("accepts the original's article for a cover", () => {
    const picked = pickWikiArticle({ artist: 'Johnny Cash', title: 'Hurt' }, pagesOf(hurtPages));

    expect(picked?.pageTitle).toBe('Hurt (Nine Inch Nails song)');
  });

  it('skips the band article', () => {
    const bandOnly = pagesOf(yellowPages).filter((page) => page.title === 'Coldplay');

    expect(pickWikiArticle({ artist: 'Coldplay', title: 'Coldplay' }, bandOnly)).toBeNull();
  });

  it('rejects a same-name song by another artist', () => {
    const other: WikiPage = {
      index: 1,
      title: 'Hurt (Christina Aguilera song)',
      url: 'u',
      extract: '"Hurt" is a song by American singer Christina Aguilera.',
      isDisambiguation: false,
    };

    expect(pickWikiArticle({ artist: 'Johnny Cash', title: 'Hurt' }, [other])).toBeNull();
  });

  it('cuts a long extract at a sentence end within 1400 chars', () => {
    const sentence = 'Coldplay recorded this song in a long session that went on. ';
    const long: WikiPage = {
      index: 1,
      title: 'Yellow (Coldplay song)',
      url: 'u',
      extract: sentence.repeat(40),
      isDisambiguation: false,
    };
    const extract = pickWikiArticle({ artist: 'Coldplay', title: 'Yellow' }, [long])?.extract ?? '';

    expect(extract.length).toBeLessThanOrEqual(1400);
    expect(extract.endsWith('on.')).toBe(true);
  });
});

describe('songWikiQuery', () => {
  it('drops bracketed text from the title', () => {
    expect(songWikiQuery('Coldplay', 'Yellow (Remastered 2011)')).toBe('Yellow Coldplay song');
  });
});
