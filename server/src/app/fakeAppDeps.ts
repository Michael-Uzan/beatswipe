import { fakeEnrichDeps } from '../enrich/fakeEnrichDeps';
import { fakeImportDeps } from '../import/fakeImportDeps';
import { fakeQuizDeps } from '../quiz/fakeQuizDeps';
import type { AppDeps } from '../types/app.types';

// Test helper: an app with fakes everywhere; pass only what the test cares about.
export function fakeAppDeps(overrides: Partial<AppDeps> = {}): AppDeps {
  return {
    healthChecks: [],
    pingTimeoutMs: 50,
    importDeps: fakeImportDeps(),
    enrichDeps: fakeEnrichDeps(),
    quizDeps: fakeQuizDeps(),
    debugRoutes: true,
    ...overrides,
  };
}
