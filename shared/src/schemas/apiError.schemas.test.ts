import { describe, expect, it } from 'vitest';

import { apiErrorBodySchema } from './apiError.schemas';

describe('apiErrorBodySchema', () => {
  it('accepts the canonical error body', () => {
    const result = apiErrorBodySchema.safeParse({ error: { code: 'NOT_FOUND', message: 'x' } });

    expect(result.success).toBe(true);
  });

  it("rejects an unknown code so a typo can't reach clients", () => {
    const result = apiErrorBodySchema.safeParse({ error: { code: 'NOPE', message: 'x' } });

    expect(result.success).toBe(false);
  });

  it("rejects extra top-level keys so a stack trace can't ride along", () => {
    const body = { error: { code: 'INTERNAL', message: 'x' }, stack: 'Error: boom\n    at foo' };
    const result = apiErrorBodySchema.safeParse(body);

    expect(result.success).toBe(false);
  });
});
