import { describe, expect, it } from 'vitest';

import { countingThrottle, type FakeReply, fakeHttp, ok, text } from '../http/fakeHttp';
import { createWikipediaClient } from './createWikipediaClient';
import { emptyWikiBody, thrillerPages, wikiBody, yellowPages } from './wikipedia.fixtures';
import { WikipediaError } from './WikipediaError';

function setup(replies: Array<FakeReply | Error>) {
  const fake = fakeHttp(replies);
  const { throttle, counter } = countingThrottle();
  const client = createWikipediaClient({ http: fake.http, throttle });

  return { client, counter, ...fake };
}

describe('createWikipediaClient', () => {
  it('maps search pages in rank order', async () => {
    const shuffled = [...yellowPages].reverse();
    const { client } = setup([ok(wikiBody(shuffled))]);
    const pages = await client.search('Yellow Coldplay song');

    expect(pages.map((page) => page.index)).toEqual([1, 2, 3, 4, 5]);
    expect(pages[0]).toMatchObject({
      title: 'Yellow (Coldplay song)',
      url: 'https://en.wikipedia.org/wiki/Yellow_(Coldplay_song)',
      isDisambiguation: false,
    });
  });

  it('flags a disambiguation page', async () => {
    const { client } = setup([ok(wikiBody(thrillerPages))]);
    const pages = await client.search('Thriller');

    expect(pages.find((page) => page.title === 'Thriller')?.isDisambiguation).toBe(true);
  });

  it('no results is an empty list', async () => {
    const { client } = setup([ok(emptyWikiBody)]);

    await expect(client.search('zzz')).resolves.toEqual([]);
  });

  it('asks for intro extracts and urls in one call', async () => {
    const { client, urls } = setup([ok(emptyWikiBody)]);
    await client.search('Yellow Coldplay song');
    const params = new URL(urls[0] ?? '').searchParams;

    expect(params.get('gsrsearch')).toBe('Yellow Coldplay song');
    expect(params.get('generator')).toBe('search');
    expect(params.get('prop')).toBe('extracts|info|pageprops');
    expect(params.get('formatversion')).toBe('2');
  });

  it('retries the plain-text rate-limit reply wikipedia sends with a 200', async () => {
    const limited = text(200, 'You are making too many requests to the API.');
    const { client, sleeps } = setup([limited, ok(emptyWikiBody)]);

    await expect(client.search('x')).resolves.toEqual([]);
    expect(sleeps).toEqual([2000]);
  });

  it('fails with the rate limit as cause when it never lifts', async () => {
    const limited = text(200, 'You are making too many requests to the API.');
    const { client } = setup([limited, limited, limited]);
    const error = await client.search('x').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(WikipediaError);
    expect((error as Error).cause).toBeInstanceOf(Error);
  });

  it('sends the app user agent through the throttle', async () => {
    const { client, headers, counter } = setup([ok(emptyWikiBody)]);
    await client.search('x');

    expect(headers[0]).toEqual({
      'user-agent': 'BeatSwipe/0.1 (+https://github.com/Michael-Uzan/beatswipe)',
    });
    expect(counter.count).toBe(1);
  });

  it('fails on a bad status or body', async () => {
    const { client } = setup([{ status: 429, body: {} }, ok({ query: { pages: 'x' } })]);

    await expect(client.search('x')).rejects.toBeInstanceOf(WikipediaError);
    await expect(client.search('x')).rejects.toBeInstanceOf(WikipediaError);
  });
});
