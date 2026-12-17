import { apiErrorBodySchema } from '@playlist-quiz/shared';
import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createApp } from './createApp';
import { errorHandler } from './errorHandler';

function buildApp() {
  return createApp({ healthChecks: [], pingTimeoutMs: 50 });
}

// createApp mounts errorHandler last, so a throwing route has to be mounted before it here.
function buildThrowingApp() {
  const app = express();
  app.get('/boom', () => {
    throw new Error('secret internals');
  });
  app.use(errorHandler);

  return app;
}

describe('errorHandler', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns NOT_FOUND in the shared shape for unknown routes', async () => {
    const response = await request(buildApp()).get('/nope');

    expect(response.status).toBe(404);
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('NOT_FOUND');
  });

  it('returns INVALID_JSON for a malformed body instead of an HTML page', async () => {
    const response = await request(buildApp())
      .post('/health')
      .set('Content-Type', 'application/json')
      .send('{bad');

    expect(response.status).toBe(400);
    expect(response.type).toBe('application/json');
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('INVALID_JSON');
  });

  it('answers an oversized body with 413 instead of blaming the server', async () => {
    const hugeBody = JSON.stringify({ blob: 'x'.repeat(200_000) });
    const response = await request(buildApp())
      .post('/health')
      .set('Content-Type', 'application/json')
      .send(hugeBody);

    expect(response.status).toBe(413);
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('BAD_REQUEST');
  });

  it('hides stack traces on unexpected errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const response = await request(buildThrowingApp()).get('/boom');

    expect(response.status).toBe(500);
    expect(apiErrorBodySchema.parse(response.body).error.code).toBe('INTERNAL');
    expect(response.text).not.toContain('at ');
    expect(response.text).not.toContain('secret internals');
  });
});
