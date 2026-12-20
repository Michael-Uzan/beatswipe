import type { EnrichDeps } from './enrich.types';
import type { HealthCheck } from './health.types';
import type { ImportDeps } from './import.types';

export interface AppDeps {
  healthChecks: HealthCheck[];
  pingTimeoutMs: number;
  importDeps: ImportDeps;
  enrichDeps: EnrichDeps;
  // Debug routes expose stored track data; never mounted in production.
  debugRoutes: boolean;
}

export interface ClientHttpError {
  status: number;
  message: string;
}

export interface AppErrorOptions extends ErrorOptions {
  logDetail?: string;
}
