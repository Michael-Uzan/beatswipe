import type { NODE_ENV } from '../consts/env.consts';

export type NodeEnv = (typeof NODE_ENV)[keyof typeof NODE_ENV];

export interface Env {
  nodeEnv: NodeEnv;
  port: number;
  mongoUrl: string;
  redisUrl: string;
  youtubeApiKey: string;
  getsongbpmApiKey: string | null;
}
