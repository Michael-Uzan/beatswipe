import { wikiSearchResponseSchema } from '../sources/wikipedia/wikipedia.schemas';
import { toWikiPages } from '../sources/wikipedia/createWikipediaClient';
import { hurtPages, wikiBody } from '../sources/wikipedia/wikipedia.fixtures';
import { cashRecordingBody } from '../sources/musicbrainz/musicbrainz.fixtures';
import { INVENTED_LYRICS } from '../sources/lrclib/lrclib.fixtures';
import { FakeDeezerClient } from '../sources/deezer/FakeDeezerClient';
import { FakeGetsongbpmClient } from '../sources/getsongbpm/FakeGetsongbpmClient';
import { FakeLrclibClient } from '../sources/lrclib/FakeLrclibClient';
import { FakeMusicbrainzClient } from '../sources/musicbrainz/FakeMusicbrainzClient';
import { FakeWikipediaClient } from '../sources/wikipedia/FakeWikipediaClient';
import type { TrackRecord } from '../types/store.types';
import { type FakeEnrichDeps, fakeEnrichDeps } from './fakeEnrichDeps';

export const HURT_ISRC = 'USDJ20200650';

export function hurtRecord(): TrackRecord {
  return {
    isrc: HURT_ISRC,
    deezerId: 128846783,
    title: 'Hurt',
    titleShort: 'Hurt',
    artist: 'Johnny Cash',
    album: 'American IV: The Man Comes Around',
    durationSec: 216,
    rank: 806548,
    matchedAt: new Date('2026-12-18T10:00:00Z'),
  };
}

// Test helper: every source knows Johnny Cash - Hurt (real shapes, invented lyrics).
export function hurtSources(overrides: Partial<FakeEnrichDeps> = {}): FakeEnrichDeps {
  const ref = {
    id: '25d8de5e-3662-4ffd-8dea-511a696ac3e7',
    title: 'Hurt',
    lengthMs: 218533,
    firstReleaseDate: '2002-11-05',
  };
  const pages = toWikiPages(wikiSearchResponseSchema.parse(wikiBody(hurtPages)));
  const tempoSong = { id: 'g1', title: 'Hurt', artist: 'Johnny Cash', tempo: 94, keyOf: 'Am' };
  const lyrics = { id: 16232, instrumental: false, plainLyrics: INVENTED_LYRICS };

  return fakeEnrichDeps({
    musicbrainz: new FakeMusicbrainzClient({
      [HURT_ISRC]: { refs: [ref], recording: cashRecordingBody },
    }),
    deezer: new FakeDeezerClient({}, { 128846783: '2013-01-15' }),
    tempo: new FakeGetsongbpmClient({ 'Johnny Cash|Hurt': [tempoSong] }),
    wikipedia: new FakeWikipediaClient({ 'Hurt Johnny Cash song': pages }),
    lrclib: new FakeLrclibClient({ 'Johnny Cash|Hurt': lyrics }),
    ...overrides,
  });
}

export function externalCalls(deps: FakeEnrichDeps): number {
  const tempoCalls = deps.tempo?.calls.length ?? 0;

  return (
    deps.musicbrainz.calls.length +
    deps.deezer.trackIds.length +
    tempoCalls +
    deps.wikipedia.queries.length +
    deps.lrclib.calls.length
  );
}
