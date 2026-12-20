import type { HealthCheck } from './health.types';
import type { ImportDeps } from './import.types';

export interface AppDeps {
  healthChecks: HealthCheck[];
  pingTimeoutMs: number;
  importDeps: ImportDeps;
}

export interface ClientHttpError {
  status: number;
  message: string;
}

export interface AppErrorOptions extends ErrorOptions {
  logDetail?: string;
}
