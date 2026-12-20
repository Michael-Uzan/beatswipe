import {
  type ImportPlaylistRequest,
  importPlaylistRequestSchema,
  type ManualMatchRequest,
  manualMatchRequestSchema,
} from '@beatswipe/shared';
import { type Request, Router } from 'express';

import { validateBody } from '../app/validateBody';
import { importPlaylist } from '../import/importPlaylist';
import { manualMatch } from '../import/manualMatch';
import type { ImportDeps } from '../types/import.types';

export function createPlaylistsRouter(deps: ImportDeps): Router {
  const router = Router();
  router.post(
    '/api/playlists/import',
    validateBody(importPlaylistRequestSchema),
    async (req, res) => {
      const { url } = req.body as ImportPlaylistRequest;
      const result = await importPlaylist(url, deps);
      res.json(result);
    },
  );
  router.post(
    '/api/playlists/:id/tracks/manual',
    validateBody(manualMatchRequestSchema),
    async (req: Request<{ id: string }>, res) => {
      const result = await manualMatch(req.params.id, req.body as ManualMatchRequest, deps);
      res.json(result);
    },
  );

  return router;
}
