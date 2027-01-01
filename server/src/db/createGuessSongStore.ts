import { Binary, type Db } from 'mongodb';

import { COLLECTION } from '../consts/db.consts';
import type { Clip, GuessSongRecord, GuessSongStore } from '../types/guess.types';

type StoredClip = Omit<Clip, 'wav'> & { wav: Binary };
type GuessSongDoc = Omit<GuessSongRecord, 'isrc' | 'clips'> & { _id: string; clips: StoredClip[] };

function toClip({ startSec, wav }: StoredClip): Clip {
  const bytes = new Uint8Array(wav.value());

  return { startSec, wav: bytes };
}

function toStoredClip({ startSec, wav }: Clip): StoredClip {
  const bytes = new Binary(wav);

  return { startSec, wav: bytes };
}

export function createGuessSongStore(db: Db): GuessSongStore {
  const collection = db.collection<GuessSongDoc>(COLLECTION.guessSongs);

  return {
    find: async (isrc) => {
      const doc = await collection.findOne({ _id: isrc });
      if (!doc) {
        return null;
      }
      const { _id, clips, ...fields } = doc;
      const record = { isrc: _id, ...fields, clips: clips.map(toClip) };

      return record;
    },
    save: async ({ isrc, clips, ...fields }) => {
      const doc = { ...fields, clips: clips.map(toStoredClip) };
      await collection.replaceOne({ _id: isrc }, doc, { upsert: true });
    },
  };
}
