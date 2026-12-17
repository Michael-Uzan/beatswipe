import { describe, expect, it } from 'vitest';

import { EnvError } from './EnvError';
import { loadEnv } from './loadEnv';

const validSource = {
  PORT: '4100',
  NODE_ENV: 'test',
  MONGO_URL: 'mongodb://localhost:27017/playlist-quiz',
  REDIS_URL: 'redis://localhost:6379',
};

function catchEnvError(source: Record<string, string | undefined>): EnvError {
  try {
    loadEnv(source);
  } catch (error) {
    if (error instanceof EnvError) {
      return error;
    }
    throw error;
  }
  throw new Error('expected loadEnv to throw');
}

describe('loadEnv', () => {
  it('parses a valid env and coerces PORT to a number', () => {
    const env = loadEnv(validSource);

    expect(env).toEqual({
      nodeEnv: 'test',
      port: 4100,
      mongoUrl: validSource.MONGO_URL,
      redisUrl: validSource.REDIS_URL,
    });
  });

  it('defaults PORT to 4000 and NODE_ENV to development', () => {
    const env = loadEnv({ MONGO_URL: validSource.MONGO_URL, REDIS_URL: validSource.REDIS_URL });

    expect(env.port).toBe(4000);
    expect(env.nodeEnv).toBe('development');
  });

  it('names every missing variable, not just the first', () => {
    const error = catchEnvError({ PORT: '4000' });

    expect(error.fields).toEqual(['MONGO_URL', 'REDIS_URL']);
  });

  it('treats an empty PORT as unset instead of binding a random port', () => {
    const env = loadEnv({ ...validSource, PORT: '' });

    expect(env.port).toBe(4000);
  });

  it('rejects a non-numeric PORT', () => {
    const error = catchEnvError({ ...validSource, PORT: 'abc' });

    expect(error.fields).toEqual(['PORT']);
  });

  it('never echoes a secret from a bad URL', () => {
    const error = catchEnvError({ ...validSource, MONGO_URL: 'http://user:hunter2@host' });

    expect(error.message).toContain('MONGO_URL');
    expect(error.message).not.toContain('hunter2');
  });
});
