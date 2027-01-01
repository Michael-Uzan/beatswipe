import { type Db, MongoClient } from 'mongodb';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { loadEnv } from '../config/loadEnv';
import { COLLECTION } from '../consts/db.consts';
import type { GuessSongRecord } from '../types/guess.types';
import { createGuessSongStore } from './createGuessSongStore';

function guessSong(isrc: string, overrides: Partial<GuessSongRecord> = {}): GuessSongRecord {
  const base: GuessSongRecord = {
    isrc,
    version: 1,
    clips: [
      { startSec: 3, wav: new Uint8Array([0, 1, 127, 128, 255, 0]) },
      { startSec: 14, wav: new Uint8Array([9, 8, 7]) },
    ],
    album: null,
    albumPending: true,
    imageUrl: 'https://img.test/cover.jpg',
    coverCount: null,
    factsDone: false,
    savedAt: new Date(Date.UTC(2026, 11, 31, 10)),
  };

  return { ...base, ...overrides };
}

describe('guess song store against real mongo', () => {
  let client: MongoClient;
  let db: Db;

  beforeAll(async () => {
    client = await MongoClient.connect(loadEnv(process.env).mongoUrl);
    db = client.db(`beatswipe_int_${crypto.randomUUID().slice(0, 8)}`);
  });

  afterAll(async () => {
    await db.dropDatabase();
    await client.close();
  });

  it('clips do not come back changed or as a mongo Binary', async () => {
    const songs = createGuessSongStore(db);
    await songs.save(guessSong('ISRC-BYTES'));
    const found = await songs.find('ISRC-BYTES');

    expect(found).toEqual(guessSong('ISRC-BYTES'));
    expect(Object.getPrototypeOf(found?.clips[0]?.wav)).toBe(Uint8Array.prototype);
    await expect(songs.find('ISRC-NONE')).resolves.toBeNull();
  });

  it('saving a song twice does not leave two documents', async () => {
    const songs = createGuessSongStore(db);
    await songs.save(guessSong('ISRC-TWICE'));
    const done = { album: '8 Mile', albumPending: false, coverCount: 12, factsDone: true };
    await songs.save(guessSong('ISRC-TWICE', done));
    const docs = db.collection<{ _id: string }>(COLLECTION.guessSongs);

    expect(await docs.countDocuments({ _id: 'ISRC-TWICE' })).toBe(1);
    expect(await songs.find('ISRC-TWICE')).toEqual(guessSong('ISRC-TWICE', done));
  });
});
