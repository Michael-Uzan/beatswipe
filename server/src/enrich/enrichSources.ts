import { ENRICH_SOURCE, type EnrichSource } from '@beatswipe/shared';

import { SOURCE_STATUS } from '../consts/enrich.consts';
import type { EnrichDeps, SourceResult, TrackEnrichment } from '../types/enrich.types';
import type { TrackRecord } from '../types/store.types';
import { extractChorus, toChorusQuote } from './extractChorus';
import { parseMusicalKey } from './parseMusicalKey';
import { pickTempoMatch } from './pickTempoMatch';
import { pickWikiArticle, songWikiQuery } from './pickWikiArticle';
import { pickRecording, toCredits } from './toCredits';

type Result<S extends EnrichSource> = NonNullable<TrackEnrichment[S]>;
type Runner<S extends EnrichSource> = (track: TrackRecord, deps: EnrichDeps) => Promise<Result<S>>;

function outcome<T>(data: T | null, at: Date): SourceResult<T> {
  return data === null
    ? { status: SOURCE_STATUS.notFound, at }
    : { status: SOURCE_STATUS.found, at, data };
}

async function musicbrainz(track: TrackRecord, deps: EnrichDeps) {
  const ref = pickRecording(await deps.musicbrainz.lookupIsrc(track.isrc), track.durationSec);
  const credits = ref ? toCredits(await deps.musicbrainz.getRecording(ref.id), ref) : null;

  return outcome(credits, deps.now());
}

async function deezerRelease(track: TrackRecord, deps: EnrichDeps) {
  const { releaseDate } = await deps.deezer.getTrack(track.deezerId);

  return outcome(releaseDate === null ? null : { releaseDate }, deps.now());
}

async function tempo(track: TrackRecord, deps: EnrichDeps) {
  const songs = (await deps.tempo?.search(track.artist, track.titleShort)) ?? [];
  const song = pickTempoMatch({ artist: track.artist, title: track.titleShort }, songs);
  const data = song?.tempo ? { bpm: song.tempo, key: parseMusicalKey(song.keyOf) } : null;

  return outcome(data, deps.now());
}

async function wikipedia(track: TrackRecord, deps: EnrichDeps) {
  const pages = await deps.wikipedia.search(songWikiQuery(track.artist, track.titleShort));
  const wanted = { artist: track.artist, title: track.titleShort };

  return outcome(pickWikiArticle(wanted, pages), deps.now());
}

// Raw text goes to Redis only; Mongo gets the id and a ≤ 25-word chorus quote.
async function lyrics(track: TrackRecord, deps: EnrichDeps) {
  const found = await deps.lrclib.find({
    artist: track.artist,
    title: track.titleShort,
    album: track.album,
    durationSec: track.durationSec,
  });
  if (found?.plainLyrics) {
    await deps.lyricsCache.save(track.isrc, found.plainLyrics);
  }
  const chorus = found?.plainLyrics ? extractChorus(found.plainLyrics) : null;
  const data = found
    ? { lrclibId: found.id, instrumental: found.instrumental, chorusQuote: toChorusQuote(chorus) }
    : null;

  return outcome(data, deps.now());
}

export const SOURCE_RUNNERS: { [S in EnrichSource]: Runner<S> } = {
  [ENRICH_SOURCE.musicbrainz]: musicbrainz,
  [ENRICH_SOURCE.deezerRelease]: deezerRelease,
  [ENRICH_SOURCE.tempo]: tempo,
  [ENRICH_SOURCE.wikipedia]: wikipedia,
  [ENRICH_SOURCE.lyrics]: lyrics,
};
