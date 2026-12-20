import type { HttpDeps, Throttle } from '../../types/http.types';

export interface FakeReply {
  status: number;
  body: unknown;
  raw?: boolean;
}

// Test helper: queued replies (or network errors); records urls, headers and sleeps.
export function fakeHttp(replies: Array<FakeReply | Error>) {
  const urls: string[] = [];
  const headers: Array<RequestInit['headers']> = [];
  const sleeps: number[] = [];
  const queue = [...replies];
  const http: HttpDeps = {
    fetch: (input, init) => {
      urls.push(input instanceof Request ? input.url : input.toString());
      headers.push(init?.headers);
      const reply = queue.shift();
      if (!reply) {
        return Promise.reject(new Error('no reply queued'));
      }
      if (reply instanceof Error) {
        return Promise.reject(reply);
      }

      const text = reply.raw ? String(reply.body) : JSON.stringify(reply.body);

      return Promise.resolve(new Response(text, { status: reply.status }));
    },
    sleep: (ms) => {
      sleeps.push(ms);

      return Promise.resolve();
    },
  };

  return { http, urls, headers, sleeps };
}

export function ok(body: unknown): FakeReply {
  return { status: 200, body };
}

// A non-json body, e.g. Wikipedia's plain-text rate-limit reply.
export function text(status: number, body: string): FakeReply {
  return { status, body, raw: true };
}

// Test helper: runs every task at once and counts them.
export function countingThrottle() {
  const counter = { count: 0 };
  const throttle: Throttle = (task) => {
    counter.count += 1;

    return task();
  };

  return { throttle, counter };
}
