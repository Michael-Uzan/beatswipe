import { MongoClient } from 'mongodb';
import type { RedisClientType } from 'redis';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { SOURCE_STATUS } from '../consts/enrich.consts';
import { startServer } from '../app/startServer';
import {
  deezerSearchKey,
  rawLyricsKey,
  wikiSearchKey,
  youtubePlaylistKey,
} from '../cache/cacheKeys';
import { connectRedis } from '../cache/connectRedis';
import { loadEnv } from '../config/loadEnv';
import { connectMongo } from '../db/connectMongo';
import { songWikiQuery } from '../enrich/pickWikiArticle';
import { strictQuery } from '../import/deezerQuery';
import { deezerItem, searchBody, trackBody } from '../sources/deezer/deezer.fixtures';
import { lrclibTrack } from '../sources/lrclib/lrclib.fixtures';
import { cashIsrcBody, cashRecordingBody } from '../sources/musicbrainz/musicbrainz.fixtures';
import { wikiBody } from '../sources/wikipedia/wikipedia.fixtures';
import { playlistItemsBody, videosBody } from '../sources/youtube/youtube.fixtures';
import type { TrackEnrichment } from '../types/enrich.types';
import type { RunningServer } from '../types/server.types';

interface TrackDoc {
  _id: string;
  enrichment?: TrackEnrichment;
}

// Random names keep this run's Redis keys and Mongo db apart from dev data.
const runId = crypto.randomUUID().slice(0, 8);
const playlistId = `PLenr${runId}`;
const artist = `Int Artist ${runId}`;
const title = 'Int Song';
const isrc = `QZ${runId.toUpperCase()}00`;

const wikiPages = [
  {
    index: 1,
    title,
    fullurl: 'https://en.wikipedia.org/wiki/Int_Song',
    extract: `"${title}" is a song by ${artist}.`,
  },
];

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200 });
}

function deezerBody(url: URL): unknown {
  return url.pathname.startsWith('/track/')
    ? trackBody()
    : searchBody([deezerItem({ artist, title, duration: 210, isrc })]);
}

function youtubeBody(url: URL): unknown {
  return url.pathname.endsWith('/playlistItems')
    ? playlistItemsBody(['enr1'])
    : videosBody([{ id: 'enr1', title: `${artist} - ${title}`, duration: 'PT3M30S' }]);
}

function musicbrainzBody(url: URL): unknown {
  return url.pathname.includes('/isrc/') ? { ...cashIsrcBody, isrc } : cashRecordingBody;
}

// Serves recorded bodies by host; any other host fails the test loudly.
function fakeFetch(input: string | URL | Request): Promise<Response> {
  const url = new URL(input instanceof Request ? input.url : input.toString());
  const bodies: Record<string, (target: URL) => unknown> = {
    'api.deezer.com': deezerBody,
    'www.googleapis.com': youtubeBody,
    'musicbrainz.org': musicbrainzBody,
    'en.wikipedia.org': () => wikiBody(wikiPages),
    'lrclib.net': () => lrclibTrack({ trackName: title, artistName: artist, duration: 210 }),
  };
  const body = bodies[url.hostname];
  if (!body) {
    return Promise.reject(new Error(`unexpected host ${url.hostname}`));
  }

  return Promise.resolve(jsonResponse(body(url)));
}

describe('playlist enrich against real mongo and redis', () => {
  const baseEnv = loadEnv(process.env);
  const mongoUrl = new URL(baseEnv.mongoUrl);
  mongoUrl.pathname = `/beatswipe_int_${runId}`;
  let server: RunningServer;
  let redis: RedisClientType;

  beforeAll(async () => {
    const env = { ...baseEnv, mongoUrl: mongoUrl.toString(), port: 0, getsongbpmApiKey: null };
    server = await startServer({ env, fetch: fakeFetch, connectMongo, connectRedis });
    redis = await connectRedis(baseEnv.redisUrl);
  });

  afterAll(async () => {
    await server.close();
    await redis.del([
      youtubePlaylistKey(playlistId),
      deezerSearchKey(strictQuery({ artist, title, durationSec: 0 })),
      wikiSearchKey(songWikiQuery(artist, title)),
      rawLyricsKey(isrc),
    ]);
    await redis.close();
    const mongo = await MongoClient.connect(mongoUrl.toString());
    await mongo.db().dropDatabase();
    await mongo.close();
  });

  it('enrichment lands in mongo and raw lyrics only in redis', async () => {
    const api = request(`http://localhost:${server.port}`);
    const url = `https://www.youtube.com/playlist?list=${playlistId}`;
    const imported = await api.post('/api/playlists/import').send({ url });
    const { playlistId: id } = imported.body as { playlistId: string };
    const enriched = await api.post(`/api/playlists/${id}/enrich`);

    const mongo = await MongoClient.connect(mongoUrl.toString());
    const doc = await mongo.db().collection<TrackDoc>('tracks').findOne({ _id: isrc });
    await mongo.close();
    const ttl = await redis.ttl(rawLyricsKey(isrc));

    expect(enriched.status).toBe(200);
    expect(doc?.enrichment?.lyrics).toMatchObject({
      status: SOURCE_STATUS.found,
      data: { chorusQuote: expect.any(String) as string },
    });
    expect(JSON.stringify(doc)).not.toContain('plainLyrics');
    expect(JSON.stringify(doc)).not.toContain('Paper boats along the gutter');
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(3600);
  });
});
