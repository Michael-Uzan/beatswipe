import { envSchema } from '../schemas/env.schemas';
import type { Env } from '../types/env.types';
import { EnvError } from './EnvError';

export function loadEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (result.success) {
    return result.data;
  }
  // Paths only: issue messages and inputs can carry the received value (a password in a URL).
  const paths = result.error.issues.map((issue) => String(issue.path[0]));
  const fields = [...new Set(paths)];

  throw new EnvError(fields);
}
