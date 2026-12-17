import type { HealthCheck } from './health.types';

export interface AppDeps {
  healthChecks: HealthCheck[];
  pingTimeoutMs: number;
}

export interface ClientHttpError {
  status: number;
  message: string;
}
