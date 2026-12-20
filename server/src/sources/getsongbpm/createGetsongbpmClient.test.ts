import { describe, expect, it } from 'vitest';

import { countingThrottle, type FakeReply, fakeHttp, ok } from '../http/fakeHttp';
import { createGetsongbpmClient } from './createGetsongbpmClient';
import { gsbNoResultBody, gsbSearchBody, gsbSong } from './getsongbpm.fixtures';
import { GetsongbpmError } from './GetsongbpmError';

function messageChain(error: unknown): string {
  const parts: string[] = [];
  let current: unknown = error;
  while (current instanceof Error) {
    parts.push(current.message);
    current = current.cause;
  }

  return parts.join(' | ');
}

function setup(replies: Array<FakeReply | Error>) {
  const fake = fakeHttp(replies);
  const { throttle, counter } = countingThrottle();
  const client = createGetsongbpmClient({ apiKey: 'secret123', http: fake.http, throttle });

  return { client, counter, ...fake };
}

describe('createGetsongbpmClient', () => {
  it('maps a search hit', async () => {
    const { client } = setup([ok(gsbSearchBody([gsbSong()]))]);

    await expect(client.search('Metallica', 'Master of Puppets')).resolves.toEqual([
      { id: 'o2r0L', title: 'Master of Puppets', artist: 'Metallica', tempo: 220, keyOf: 'Em' },
    ]);
  });

  it('builds the both-type lookup and keeps the key out of the url', async () => {
    const { client, urls, headers } = setup([ok(gsbSearchBody([]))]);
    await client.search('AC/DC', 'Back in Black');
    const url = new URL(urls[0] ?? '');

    expect(url.origin + url.pathname).toBe('https://api.getsong.co/search/');
    expect(url.searchParams.get('type')).toBe('both');
    expect(url.searchParams.get('lookup')).toBe('song:Back in Black artist:AC/DC');
    expect(urls[0]).not.toContain('secret123');
    expect(headers[0]).toMatchObject({ 'x-api-key': 'secret123' });
  });

  it('a no-result body is an empty list', async () => {
    const { client } = setup([ok(gsbNoResultBody)]);

    await expect(client.search('Nobody', 'Nothing')).resolves.toEqual([]);
  });

  it('a song without a usable tempo or key keeps nulls', async () => {
    const { client } = setup([ok(gsbSearchBody([gsbSong({ tempo: '', key_of: null })]))]);
    const [song] = await client.search('Metallica', 'Master of Puppets');

    expect(song).toMatchObject({ tempo: null, keyOf: null });
  });

  it('error message never contains the api key', async () => {
    const { client } = setup([{ status: 401, body: 'bad key secret123' }]);
    const error: unknown = await client.search('A', 'B').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(GetsongbpmError);
    expect(messageChain(error)).not.toContain('secret123');
  });

  it('runs every request through the throttle', async () => {
    const { client, counter } = setup([ok(gsbSearchBody([])), ok(gsbSearchBody([]))]);
    await client.search('A', 'B');
    await client.search('C', 'D');

    expect(counter.count).toBe(2);
  });
});
