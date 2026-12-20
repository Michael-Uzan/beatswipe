import { type Request, Router } from 'express';

import { enrichPlaylist } from '../enrich/enrichPlaylist';
import type { EnrichDeps } from '../types/enrich.types';

export function createEnrichRouter(deps: EnrichDeps): Router {
  const router = Router();
  router.post('/api/playlists/:id/enrich', async (req: Request<{ id: string }>, res) => {
    const result = await enrichPlaylist(req.params.id, deps);
    res.json(result);
  });

  return router;
}
