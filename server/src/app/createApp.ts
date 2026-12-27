import express, { type Express } from 'express';

import { createDebugRouter } from '../routes/debug.routes';
import { createEnrichRouter } from '../routes/enrich.routes';
import { createHealthRouter } from '../routes/health.routes';
import { createPlaylistsRouter } from '../routes/playlists.routes';
import { createQuizRouter } from '../routes/quiz.routes';
import type { AppDeps } from '../types/app.types';
import { errorHandler, notFoundHandler } from './errorHandler';

export function createApp(deps: AppDeps): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());
  app.use(createHealthRouter(deps.healthChecks, deps.pingTimeoutMs));
  app.use(createPlaylistsRouter(deps.importDeps));
  app.use(createEnrichRouter(deps.enrichDeps));
  app.use(createQuizRouter(deps.quizDeps));
  if (deps.debugRoutes) {
    app.use(createDebugRouter(deps.enrichDeps));
  }
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
