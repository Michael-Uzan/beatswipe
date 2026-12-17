import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { withTimeout } from './async.utils';

describe('withTimeout', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolves when work finishes first', async () => {
    const result = await withTimeout(Promise.resolve('done'), 1000, 'mongo ping');

    expect(result).toBe('done');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('rejects with the label when work hangs', async () => {
    const pending = withTimeout(new Promise(() => undefined), 1000, 'redis ping');
    const assertion = expect(pending).rejects.toThrow('redis ping timed out after 1000ms');
    await vi.advanceTimersByTimeAsync(1000);

    await assertion;
  });
});
