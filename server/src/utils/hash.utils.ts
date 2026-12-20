import { createHash } from 'node:crypto';

export function hashKey(value: string): string {
  return createHash('sha256').update(value).digest('hex').slice(0, 32);
}
