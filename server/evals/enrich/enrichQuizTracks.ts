import { SOURCE_STATUS } from '../../src/consts/enrich.consts';
import { enrichTrack } from '../../src/enrich/enrichTrack';
import { pickQuizTracks } from '../../src/enrich/pickQuizTracks';
import type { FakeTrackStore } from '../../src/db/FakeTrackStore';
import type { EnrichDeps } from '../../src/types/enrich.types';
import type { ImportedVideo } from '@beatswipe/shared';
import type { EnrichEvalTrack } from './enrichEval.types';

// Sequential on purpose: the live sources are rate limited, and the throttles do the spacing.
export async function enrichQuizTracks(
  videos: ImportedVideo[],
  deps: EnrichDeps,
  tracks: FakeTrackStore,
): Promise<EnrichEvalTrack[]> {
  const results: EnrichEvalTrack[] = [];
  for (const video of pickQuizTracks(videos)) {
    const isrc = video.match.track?.isrc;
    const record = isrc ? tracks.records.get(isrc) : undefined;
    if (!record) {
      continue;
    }
    const { sources, releaseYear } = await enrichTrack(record, video.releaseYear, deps);
    const enrichment = tracks.records.get(record.isrc)?.enrichment;
    const wiki = enrichment?.wikipedia;
    const lyrics = enrichment?.lyrics;
    const lyricsData = lyrics?.status === SOURCE_STATUS.found ? lyrics.data : null;
    results.push({
      isrc: record.isrc,
      artist: record.artist,
      title: record.title,
      sources,
      trustedYear: releaseYear.trusted,
      wikiPage: wiki?.status === SOURCE_STATUS.found ? wiki.data.pageTitle : null,
      hasLyrics: lyricsData !== null && !lyricsData.instrumental,
      chorusFound: Boolean(lyricsData?.chorusQuote),
    });
  }

  return results;
}
