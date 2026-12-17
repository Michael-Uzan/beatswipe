import { createClient, type RedisClientType } from 'redis';

import { CONNECT } from '../config/connect.config';
import { withTimeout } from '../utils/async.utils';

export async function connectRedis(url: string): Promise<RedisClientType> {
  // No offline queue: while Redis is down, commands fail fast instead of piling up.
  const client = createClient({ url, disableOfflineQueue: true });
  // node-redis emits 'error' on every failed reconnect; unhandled, that event crashes the process.
  client.on('error', () => undefined);
  try {
    await withTimeout(client.connect(), CONNECT.timeoutMs, 'redis connect');
  } catch (error) {
    client.destroy();
    throw error;
  }

  return client;
}
