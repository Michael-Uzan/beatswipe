import type { HealthCheck } from './health.types';
import type { YoutubeClient } from './youtube.types';

export interface AppDeps {
  healthChecks: HealthCheck[];
  pingTimeoutMs: number;
  youtube: YoutubeClient;
}

export interface ClientHttpError {
  status: number;
  message: string;
}

export interface AppErrorOptions extends ErrorOptions {
  logDetail?: string;
}
