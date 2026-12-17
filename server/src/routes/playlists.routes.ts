import { type ImportPlaylistRequest, importPlaylistRequestSchema } from '@beatswipe/shared';
import { Router } from 'express';

import { validateBody } from '../app/validateBody';
import { importPlaylist } from '../import/importPlaylist';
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

  return router;
}
