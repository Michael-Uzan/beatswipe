import { apiErrorBodySchema } from '@beatswipe/shared';
import express, { type NextFunction, type Request, type Response } from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppError } from './AppError';
import { createApp } from './createApp';
import { errorHandler } from './errorHandler';
import { FakeYoutubeClient } from '../sources/youtube/FakeYoutubeClient';

function buildApp() {
  return createApp({ healthChecks: [], pingTimeoutMs: 50, youtube: new FakeYoutubeClient() });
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

  it('hands off to Express when headers are already sent', () => {
    const error = new Error('late failure');
    const handedOff: unknown[] = [];
    const sentResponse = { headersSent: true } as unknown as Response;
    const next: NextFunction = (value?: unknown) => {
      handedOff.push(value);
    };

    errorHandler(error, {} as unknown as Request, sentResponse, next);

    expect(handedOff).toEqual([error]);
  });

  it('logs the cause of a 5xx app error so outages are diagnosable', async () => {
    const logged: unknown[] = [];
    vi.spyOn(console, 'error').mockImplementation((value: unknown) => {
      logged.push(value);
    });
    const cause = Object.assign(new Error('YouTube videos failed'), { name: 'YoutubeError' });
    const app = express();
    app.get('/upstream', () => {
      throw new AppError('UPSTREAM_ERROR', 502, 'YouTube is not answering', { cause });
    });
    app.use(errorHandler);
    const response = await request(app).get('/upstream');

    expect(response.status).toBe(502);
    expect(logged).toEqual(['YouTube is not answering [YoutubeError]']);
  });

  it('does not log a 4xx app error', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const app = express();
    app.get('/bad', () => {
      throw new AppError('VALIDATION', 400, 'bad link');
    });
    app.use(errorHandler);
    await request(app).get('/bad');

    expect(spy).not.toHaveBeenCalled();
  });

  it('logs the safe detail of a 5xx app error', async () => {
    const logged: unknown[] = [];
    vi.spyOn(console, 'error').mockImplementation((value: unknown) => {
      logged.push(value);
    });
    const app = express();
    app.get('/quota', () => {
      throw new AppError('UPSTREAM_ERROR', 502, 'YouTube is not answering', {
        logDetail: 'YouTube playlistItems returned 403 (quotaExceeded)',
      });
    });
    app.use(errorHandler);
    const response = await request(app).get('/quota');

    expect(logged).toEqual([
      'YouTube is not answering: YouTube playlistItems returned 403 (quotaExceeded)',
    ]);
    expect(response.text).not.toContain('quotaExceeded');
  });
});
