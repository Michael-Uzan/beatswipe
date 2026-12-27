import type { EnrichDeps } from './enrich.types';
import type { HealthCheck } from './health.types';
import type { ImportDeps } from './import.types';
import type { QuizDeps } from './quiz.types';

export interface AppDeps {
  healthChecks: HealthCheck[];
  pingTimeoutMs: number;
  importDeps: ImportDeps;
  enrichDeps: EnrichDeps;
  quizDeps: QuizDeps;
  // Debug routes expose stored track data; never mounted in production.
  debugRoutes: boolean;
}

export interface ClientHttpError {
  status: number;
  message: string;
}

export interface AppErrorOptions extends ErrorOptions {
  logDetail?: string;
  // Sent to the client as error.details: build it from our own data only.
  details?: unknown;
}
