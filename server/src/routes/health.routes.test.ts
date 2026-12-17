import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../app/createApp';
import type { HealthCheck, HealthReport } from '../types/health.types';
import { FakeYoutubeClient } from '../sources/youtube/FakeYoutubeClient';

function upCheck(name: HealthCheck['name']): HealthCheck {
  return { name, ping: () => Promise.resolve() };
}

function buildApp(healthChecks: HealthCheck[]) {
  return createApp({ healthChecks, pingTimeoutMs: 50, youtube: new FakeYoutubeClient() });
}

describe('GET /health', () => {
  it('reports ok when every service answers', async () => {
    const response = await request(buildApp([upCheck('mongo'), upCheck('redis')])).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', services: { mongo: 'up', redis: 'up' } });
  });

  it('reports degraded when one service throws', async () => {
    const brokenMongo: HealthCheck = {
      name: 'mongo',
      ping: () => Promise.reject(new Error('connection reset')),
    };
    const response = await request(buildApp([brokenMongo, upCheck('redis')])).get('/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'degraded', services: { mongo: 'down', redis: 'up' } });
  });

  it('does not hang when a service never answers', async () => {
    const frozenRedis: HealthCheck = { name: 'redis', ping: () => new Promise(() => undefined) };
    const startedAt = Date.now();
    const response = await request(buildApp([upCheck('mongo'), frozenRedis])).get('/health');

    expect(response.status).toBe(503);
    const report = response.body as HealthReport;

    expect(report.services).toEqual({ mongo: 'up', redis: 'down' });
    expect(Date.now() - startedAt).toBeLessThan(500);
  });
});
