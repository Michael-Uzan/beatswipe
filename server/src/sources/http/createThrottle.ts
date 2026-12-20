import type { Throttle, ThrottleConfig } from '../../types/http.types';

// Spaces task starts at least minIntervalMs apart, in call order. Tasks may still overlap.
export function createThrottle(config: ThrottleConfig): Throttle {
  let queue: Promise<void> = Promise.resolve();
  let nextStartAt: number | null = null;

  async function waitTurn(): Promise<void> {
    const waitMs = nextStartAt === null ? 0 : nextStartAt - config.now();
    if (waitMs > 0) {
      await config.sleep(waitMs);
    }
    nextStartAt = config.now() + config.minIntervalMs;
  }

  return function throttle<T>(task: () => Promise<T>): Promise<T> {
    const turn = queue.then(waitTurn);
    queue = turn;

    return turn.then(task);
  };
}
