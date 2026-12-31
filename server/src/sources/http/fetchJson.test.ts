import { describe, expect, it } from 'vitest';

import type { HttpDeps, JsonResponse } from '../../types/http.types';
import { fetchJson } from './fetchJson';

type Reply = Response | Error;

function fakeHttp(replies: Reply[]) {
  const requested: string[] = [];
  const headers: Array<RequestInit['headers']> = [];
  const sleeps: number[] = [];
  const queue = [...replies];
  const deps: HttpDeps = {
    fetch: (input, init) => {
      headers.push(init?.headers);
      requested.push(input instanceof Request ? input.url : input.toString());
      const reply = queue.shift();
      if (!reply) {
        return Promise.reject(new Error('no reply queued'));
      }

      return reply instanceof Error ? Promise.reject(reply) : Promise.resolve(reply);
    },
    sleep: (ms) => {
      sleeps.push(ms);

      return Promise.resolve();
    },
  };

  return { deps, requested, headers, sleeps };
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

describe('fetchJson', () => {
  it('returns status and parsed body', async () => {
    const http = fakeHttp([json(200, { ok: true })]);

    await expect(fetchJson('https://api.test/x', http.deps, 'test')).resolves.toEqual({
      status: 200,
      body: { ok: true },
    });
  });

  it('sends the given headers', async () => {
    const http = fakeHttp([json(200, {})]);
    await fetchJson('https://api.test/x', http.deps, 'test', { headers: { 'user-agent': 'UA/1' } });

    expect(http.headers).toEqual([{ 'user-agent': 'UA/1' }]);
  });

  it('retries once on a 503 then returns the 200', async () => {
    const http = fakeHttp([json(503, {}), json(200, { ok: true })]);
    const response = await fetchJson('https://api.test/x', http.deps, 'test');

    expect(response.status).toBe(200);
    expect(http.requested).toHaveLength(2);
    expect(http.sleeps).toEqual([300]);
  });

  it('retries once on a network error', async () => {
    const http = fakeHttp([new TypeError('fetch failed'), json(200, { ok: true })]);

    await expect(fetchJson('https://api.test/x', http.deps, 'test')).resolves.toMatchObject({
      status: 200,
    });
  });

  it('does not retry a 404', async () => {
    const http = fakeHttp([json(404, { error: 'nope' })]);
    const response = await fetchJson('https://api.test/x', http.deps, 'test');

    expect(response.status).toBe(404);
    expect(http.requested).toHaveLength(1);
  });

  it('gives up after one retry', async () => {
    const http = fakeHttp([json(500, {}), json(502, {}), json(200, {})]);

    await expect(fetchJson('https://api.test/x', http.deps, 'test')).rejects.toThrow('test failed');
    expect(http.requested).toHaveLength(2);
  });

  it('keeps the last http status as the cause code so logs show why it failed', async () => {
    const http = fakeHttp([json(503, {}), json(502, {})]);
    const error: unknown = await fetchJson('https://api.test/x', http.deps, 'test').catch(
      (caught: unknown) => caught,
    );

    expect((error as Error).cause).toMatchObject({ name: 'HttpStatusError', code: 502 });
  });

  it('gives up after a timeout and its retry', async () => {
    const timeout = new DOMException('timed out', 'TimeoutError');
    const http = fakeHttp([timeout, timeout]);

    await expect(fetchJson('https://api.test/x', http.deps, 'test')).rejects.toThrow('test failed');
  });

  it('does not put the url in the error', async () => {
    const url = 'https://api.test/x?key=SECRET';
    const http = fakeHttp([new TypeError(`fetch failed ${url}`), new TypeError(url)]);
    const error: unknown = await fetchJson(url, http.deps, 'test').catch(
      (caught: unknown) => caught,
    );

    expect((error as Error).message).not.toContain('SECRET');
  });

  it('waits each given backoff delay before its retry', async () => {
    const http = fakeHttp([json(503, {}), json(503, {}), json(200, { ok: true })]);
    const options = { retryDelaysMs: [2000, 4000] };
    const response = await fetchJson('https://api.test/x', http.deps, 'test', options);

    expect(response.status).toBe(200);
    expect(http.sleeps).toEqual([2000, 4000]);
  });

  it('retries a 200 reply the caller marks as rate limited', async () => {
    const http = fakeHttp([new Response('too many requests', { status: 200 }), json(200, {})]);
    const options = { retryWhen: (reply: JsonResponse) => reply.body === null };
    const response = await fetchJson('https://api.test/x', http.deps, 'test', options);

    expect(response.body).toEqual({});
    expect(http.requested).toHaveLength(2);
  });

  it('returns a null body when a reply is not json', async () => {
    const http = fakeHttp([new Response('<html>', { status: 403 })]);

    await expect(fetchJson('https://api.test/x', http.deps, 'test')).resolves.toEqual({
      status: 403,
      body: null,
    });
  });

  it('gives up after the time limit the caller asked for, not the default one', async () => {
    const limits: number[] = [];
    const deps: HttpDeps = {
      fetch: (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            limits.push(1);
            reject(new Error('aborted'));
          });
        }),
      sleep: () => Promise.resolve(),
    };
    const options = { timeoutMs: 1, retryDelaysMs: [] };

    await expect(fetchJson('https://api.test/x', deps, 'test', options)).rejects.toThrow();
    expect(limits).toHaveLength(1);
  }, 1000);
});
