import type { Db } from 'mongodb';

import { createGuessSongStore } from '../db/createGuessSongStore';
import { decodeMp3 } from '../guess/audio/decodeMp3';
import { downloadPreview } from '../guess/audio/downloadPreview';
import type { EnrichDeps } from '../types/enrich.types';
import type { GuessDeps } from '../types/guess.types';
import { describeError } from '../utils/errors.utils';

interface GuessWiring {
  db: Db;
  fetch: typeof fetch;
  // Its Deezer and MusicBrainz clients are shared, so each API keeps one throttle.
  enrich: EnrichDeps;
}

function logGuessError(error: unknown): void {
  console.warn(`guess song failed: ${describeError(error)}`);
}

export function buildGuessDeps(wiring: GuessWiring): GuessDeps {
  const { db, enrich } = wiring;

  return {
    songs: createGuessSongStore(db),
    deezer: enrich.deezer,
    musicbrainz: enrich.musicbrainz,
    download: (url) => downloadPreview(url, wiring.fetch),
    decode: decodeMp3,
    now: () => new Date(),
    onError: logGuessError,
  };
}
