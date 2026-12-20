import { describe, expect, it } from 'vitest';

import { createThrottle } from './createThrottle';

function fakeClock() {
  let time = 0;

  return {
    now: () => time,
    sleep: (ms: number) => {
      time += ms;

      return Promise.resolve();
    },
    advance: (ms: number) => {
      time += ms;
    },
  };
}

describe('createThrottle', () => {
  it('spaces three calls 110ms apart', async () => {
    const clock = fakeClock();
    const throttle = createThrottle({ minIntervalMs: 110, ...clock });
    const starts: number[] = [];
    const task = () => {
      starts.push(clock.now());

      return Promise.resolve();
    };

    await Promise.all([throttle(task), throttle(task), throttle(task)]);

    expect(starts).toEqual([0, 110, 220]);
  });

  it('a failed task does not stall the queue', async () => {
    const clock = fakeClock();
    const throttle = createThrottle({ minIntervalMs: 110, ...clock });
    const failed = throttle(() => Promise.reject(new Error('boom')));
    const next = throttle(() => Promise.resolve('ok'));

    await expect(failed).rejects.toThrow('boom');
    await expect(next).resolves.toBe('ok');
  });

  it('does not wait when calls are already far apart', async () => {
    const clock = fakeClock();
    const throttle = createThrottle({ minIntervalMs: 110, ...clock });
    const starts: number[] = [];
    const task = () => {
      starts.push(clock.now());

      return Promise.resolve();
    };

    await throttle(task);
    clock.advance(500);
    await throttle(task);

    expect(starts).toEqual([0, 500]);
  });
});
