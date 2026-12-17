import { Router } from 'express';

import { HEALTH_STATUS, SERVICE_STATUS } from '../consts/health.consts';
import { HTTP_STATUS } from '../consts/http.consts';
import type { HealthCheck, HealthReport, ServiceStatus } from '../types/health.types';
import { withTimeout } from '../utils/async.utils';

async function pingService(check: HealthCheck, pingTimeoutMs: number): Promise<ServiceStatus> {
  try {
    await withTimeout(check.ping(), pingTimeoutMs, `${check.name} ping`);

    return SERVICE_STATUS.up;
  } catch {
    return SERVICE_STATUS.down;
  }
}

async function buildReport(checks: HealthCheck[], pingTimeoutMs: number): Promise<HealthReport> {
  const statuses = await Promise.all(checks.map((check) => pingService(check, pingTimeoutMs)));
  const services = Object.fromEntries(checks.map((check, i) => [check.name, statuses[i]]));
  const allUp = statuses.every((status) => status === SERVICE_STATUS.up);
  const status = allUp ? HEALTH_STATUS.ok : HEALTH_STATUS.degraded;

  return { status, services };
}

export function createHealthRouter(checks: HealthCheck[], pingTimeoutMs: number): Router {
  const router = Router();
  router.get('/health', async (_req, res) => {
    const report = await buildReport(checks, pingTimeoutMs);
    const httpStatus =
      report.status === HEALTH_STATUS.ok ? HTTP_STATUS.ok : HTTP_STATUS.serviceUnavailable;
    res.status(httpStatus).json(report);
  });

  return router;
}
