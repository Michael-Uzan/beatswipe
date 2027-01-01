import { describe, expect, it } from 'vitest';

import { downloadPreview } from './downloadPreview';

const URL_OK = 'https://cdnt-preview.dzcdn.net/secret-track.mp3';

function fakeFetch(reply: () => Response) {
  const calls: RequestInit[] = [];
  const fetchFn: typeof fetch = (_input, init) => {
    calls.push(init ?? {});

    return Promise.resolve(reply());
  };

  return { fetchFn, calls };
}

// No length header, so only counting while reading can catch the size.
function streamed(chunkBytes: number, chunks: number): Response {
  let sent = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent === chunks) {
        controller.close();

        return;
      }
      sent += 1;
      controller.enqueue(new Uint8Array(chunkBytes).fill(sent));
    },
  });

  return new Response(body);
}

async function failureOf(url: string, fetchFn: typeof fetch): Promise<string> {
  const error = await downloadPreview(url, fetchFn).then(
    () => null,
    (reason: unknown) => reason,
  );

  expect(error).toBeInstanceOf(Error);

  return JSON.stringify(error, Object.getOwnPropertyNames(error));
}

describe('downloadPreview', () => {
  it('does not lose or reorder bytes of a chunked body', async () => {
    const { fetchFn } = fakeFetch(() => streamed(2, 2));

    await expect(downloadPreview(URL_OK, fetchFn)).resolves.toEqual(new Uint8Array([1, 1, 2, 2]));
  });

  it('does not follow redirects or wait forever', async () => {
    const { fetchFn, calls } = fakeFetch(() => streamed(1, 1));

    await downloadPreview(URL_OK, fetchFn);

    expect(calls[0]?.redirect).toBe('error');
    expect(calls[0]?.signal).toBeInstanceOf(AbortSignal);
  });

  it.each([
    'http://cdnt-preview.dzcdn.net/secret-track.mp3',
    'https://evil.com/secret-track.mp3',
    'https://dzcdn.net.evil.com/secret-track.mp3',
    'https://evildzcdn.net/secret-track.mp3',
    'secret-track not a url',
  ])('does not request %s', async (url) => {
    const { fetchFn, calls } = fakeFetch(() => streamed(1, 1));

    await expect(failureOf(url, fetchFn)).resolves.not.toContain('secret-track');
    expect(calls).toHaveLength(0);
  });

  it('does not accept an error page as audio', async () => {
    const { fetchFn } = fakeFetch(() => new Response('gone', { status: 404 }));

    await expect(failureOf(URL_OK, fetchFn)).resolves.not.toContain('secret-track');
  });

  it('does not buffer a body over 2,000,000 bytes', async () => {
    const { fetchFn } = fakeFetch(() => streamed(1_000_000, 3));

    await expect(failureOf(URL_OK, fetchFn)).resolves.not.toContain('secret-track');
  });

  it('does not refuse a body of exactly 2,000,000 bytes', async () => {
    const { fetchFn } = fakeFetch(() => streamed(1_000_000, 2));

    await expect(downloadPreview(URL_OK, fetchFn)).resolves.toHaveLength(2_000_000);
  });

  it('does not leak the url through a network error', async () => {
    const fetchFn: typeof fetch = () => Promise.reject(new Error(`cannot reach ${URL_OK}`));

    await expect(failureOf(URL_OK, fetchFn)).resolves.not.toContain('secret-track');
  });
});
