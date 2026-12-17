import type { connectRedis } from '../cache/connectRedis';
import type { connectMongo } from '../db/connectMongo';
import type { Env } from './env.types';

export interface StartDeps {
  env: Env;
  fetch: typeof fetch;
  connectMongo: typeof connectMongo;
  connectRedis: typeof connectRedis;
}

export interface RunningServer {
  close: () => Promise<void>;
  port: number;
}
