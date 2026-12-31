import { describe, expect, it } from 'vitest';

import { INVENTED_VERSE } from '../sources/lrclib/lrclib.fixtures';
import { FakeMusicbrainzClient } from '../sources/musicbrainz/FakeMusicbrainzClient';
import { MusicbrainzError } from '../sources/musicbrainz/MusicbrainzError';
import { enrichTrack, needsFetch } from './enrichTrack';
import { externalCalls, HURT_ISRC, hurtRecord, hurtSources } from './enrichTrack.fixtures';
import { ENRICH_NOW } from './fakeEnrichDeps';

async function seeded(deps: ReturnType<typeof hurtSources>) {
  await deps.tracks.upsertMany([hurtRecord()]);
  const [track] = await deps.tracks.findMany([HURT_ISRC]);
  if (!track) {
    throw new Error('seed failed');
  }

  return track;
}

describe('enrichTrack', () => {
  it('fills every source and resolves the year', async () => {
    const deps = hurtSources();
    const { sources: outcomes } = await enrichTrack(await seeded(deps), null, deps);
    const [saved] = await deps.tracks.findMany([HURT_ISRC]);

    expect(outcomes).toEqual({
      musicbrainz: 'found',
      deezerRelease: 'found',
      tempo: 'found',
      wikipedia: 'found',
      lyrics: 'found',
    });
    expect(saved?.releaseYear).toEqual({ year: 2002, trusted: true });
    expect(saved?.enrichment?.tempo).toEqual({
      status: 'found',
      at: ENRICH_NOW,
      data: { bpm: 94, key: { tonic: 'A', mode: 'minor' } },
    });
    expect(saved?.enrichment?.musicbrainz).toMatchObject({ data: { isCover: true } });
    expect(saved?.enrichment?.wikipedia).toMatchObject({
      data: { pageTitle: 'Hurt (Nine Inch Nails song)' },
    });
  });

  it("a cover keeps its own year: the article is the original song's", async () => {
    const deps = hurtSources();
    const track = await seeded(deps);
    const extract = 'Hurt is a song released on April 17, 1995, by Nine Inch Nails.';
    const wikipedia = {
      status: 'found' as const,
      at: ENRICH_NOW,
      data: { pageTitle: 'Hurt', url: 'https://en.wikipedia.org/wiki/Hurt', extract },
    };
    const { releaseYear } = await enrichTrack({ ...track, enrichment: { wikipedia } }, 1995, deps);

    expect(releaseYear.year).toBe(2002);
  });

  it('a second run makes no external calls', async () => {
    const deps = hurtSources();
    await enrichTrack(await seeded(deps), null, deps);
    const before = externalCalls(deps);
    const [again] = await deps.tracks.findMany([HURT_ISRC]);
    const { sources: outcomes } = await enrichTrack(again ?? hurtRecord(), null, deps);

    expect(externalCalls(deps)).toBe(before);
    expect(new Set(Object.values(outcomes))).toEqual(new Set(['cached']));
  });

  it('one failing source leaves the others saved', async () => {
    const down = new FakeMusicbrainzClient({}, new MusicbrainzError('musicbrainz lookup failed'));
    const deps = hurtSources({ musicbrainz: down });
    const { sources: outcomes } = await enrichTrack(await seeded(deps), null, deps);
    const [saved] = await deps.tracks.findMany([HURT_ISRC]);

    expect(outcomes.musicbrainz).toBe('failed');
    expect(outcomes.wikipedia).toBe('found');
    expect(saved?.enrichment?.musicbrainz).toBeUndefined();
    expect(saved?.releaseYear).toEqual({ year: 2013, trusted: true });
  });

  it('reports why a source failed instead of hiding the error', async () => {
    const error = new MusicbrainzError('musicbrainz lookup failed');
    const deps = hurtSources({ musicbrainz: new FakeMusicbrainzClient({}, error) });
    await enrichTrack(await seeded(deps), null, deps);

    expect(deps.sourceErrors).toEqual([{ source: 'musicbrainz', error }]);
  });

  it('skips tempo without an api key', async () => {
    const deps = hurtSources({ tempo: null });
    const { sources: outcomes } = await enrichTrack(await seeded(deps), null, deps);

    expect(outcomes.tempo).toBe('skipped');
  });

  it('records a song no source knows as not found', async () => {
    const deps = hurtSources({ musicbrainz: new FakeMusicbrainzClient() });
    const { sources: outcomes } = await enrichTrack(await seeded(deps), null, deps);
    const [saved] = await deps.tracks.findMany([HURT_ISRC]);

    expect(outcomes.musicbrainz).toBe('notFound');
    expect(saved?.enrichment?.musicbrainz).toEqual({ status: 'notFound', at: ENRICH_NOW });
  });

  it('saves raw lyrics to redis and only the quote to mongo', async () => {
    const deps = hurtSources();
    await enrichTrack(await seeded(deps), null, deps);
    const [saved] = await deps.tracks.findMany([HURT_ISRC]);
    const lyrics = saved?.enrichment?.lyrics;
    const quote = lyrics?.status === 'found' ? lyrics.data.chorusQuote : null;

    expect(JSON.stringify(saved)).not.toContain(INVENTED_VERSE);
    expect(quote?.startsWith('Hold on, the night is turning over')).toBe(true);
    expect(quote?.split(' ').filter((word) => word !== '/').length).toBeLessThanOrEqual(25);
    await expect(deps.lyricsCache.load(HURT_ISRC)).resolves.toContain(INVENTED_VERSE);
    expect(deps.redis.ttls.get(`lyrics:raw:${HURT_ISRC}`)).toBe(3600);
  });
});

describe('needsFetch', () => {
  const at = ENRICH_NOW;

  it('fetches a missing source, never a found one', () => {
    expect(needsFetch(undefined, at)).toBe(true);
    expect(needsFetch({ status: 'found', at, data: {} }, at)).toBe(false);
  });

  it('retries a not-found source after 7 days', () => {
    const sixDays = new Date(at.getTime() - 6 * 86_400_000);
    const eightDays = new Date(at.getTime() - 8 * 86_400_000);

    expect(needsFetch({ status: 'notFound', at: sixDays }, at)).toBe(false);
    expect(needsFetch({ status: 'notFound', at: eightDays }, at)).toBe(true);
  });
});
