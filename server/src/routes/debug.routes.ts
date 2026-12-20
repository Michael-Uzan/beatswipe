import { API_ERROR_CODE } from '@beatswipe/shared';
import { type Request, Router } from 'express';

import { AppError } from '../app/AppError';
import { API_ERROR_MESSAGE } from '../consts/apiError.consts';
import { HTTP_STATUS } from '../consts/http.consts';
import type { EnrichDeps } from '../types/enrich.types';

// Shows what enrichment stored, and proves raw lyrics sit only in Redis. Dev only.
export function createDebugRouter(deps: EnrichDeps): Router {
  const router = Router();
  router.get('/api/debug/tracks/:isrc', async (req: Request<{ isrc: string }>, res) => {
    const [track] = await deps.tracks.findMany([req.params.isrc]);
    if (!track) {
      throw new AppError(
        API_ERROR_CODE.trackNotFound,
        HTTP_STATUS.notFound,
        API_ERROR_MESSAGE.trackNotFound,
      );
    }
    const rawLyricsCached = (await deps.lyricsCache.load(track.isrc)) !== null;
    res.json({ track, rawLyricsCached });
  });

  return router;
}
