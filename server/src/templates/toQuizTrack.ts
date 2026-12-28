import { ENRICH } from '../config/enrich.config';
import { TEMPLATES } from '../config/templates.config';
import { SOURCE_STATUS } from '../consts/enrich.consts';
import { FEAT_GROUP_PATTERN } from '../consts/match.consts';
import type { SourceResult, WikiData } from '../types/enrich.types';
import type { TrackRecord } from '../types/store.types';
import type { QuizTrack, QuizWiki } from '../types/templates.types';
import { unquoted } from '../utils/text.utils';
import { isReRecording } from './reissue';
import { wikiFacts } from './wikiFacts';

const CHORUS_LINE_SEPARATOR = ' / ';

function foundData<T>(result: SourceResult<T> | undefined): T | null {
  return result?.status === SOURCE_STATUS.found ? result.data : null;
}

// Outside min–max is most likely a half- or double-time reading.
function plausibleBpm(bpm: number | undefined): number | null {
  const inRange = bpm !== undefined && bpm >= TEMPLATES.bpm.min && bpm <= TEMPLATES.bpm.max;

  return inRange ? bpm : null;
}

function chorusLines(quote: string | null | undefined): string[] | null {
  const lines = (quote ?? '')
    .split(CHORUS_LINE_SEPARATOR)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, TEMPLATES.chorusMaxLines);
  const words = lines.join(' ').split(/\s+/).length;
  const usable = lines.length > 0 && words <= ENRICH.maxChorusQuoteWords;

  return usable ? lines : null;
}

// A cover's article is the original song's, so covers never get one (see the call site).
function quizWiki(wiki: WikiData | null): QuizWiki | null {
  const facts = wiki ? wikiFacts(wiki.extract) : [];

  return wiki && facts.length > 0 ? { url: wiki.url, facts } : null;
}

// A card year needs MusicBrainz: Deezer's date is the matched album's (a reissue, a compilation).
// A cover's year, length, rank and album are always the cover recording's own.
export function toQuizTrack(record: TrackRecord, number: number): QuizTrack {
  const { isrc, artist, title, titleShort, album, durationSec, rank, enrichment } = record;
  const musicbrainz = foundData(enrichment?.musicbrainz);
  const isCover = musicbrainz?.isCover ?? null;
  const tempo = foundData(enrichment?.tempo);
  const lyrics = foundData(enrichment?.lyrics);
  const trustedYear = record.releaseYear?.trusted ? record.releaseYear.year : null;
  const vouched = Boolean(musicbrainz?.firstReleaseDate) && !isReRecording(title, album);
  const year = vouched ? trustedYear : null;
  const chorus = lyrics && !lyrics.instrumental ? chorusLines(lyrics.chorusQuote) : null;
  const quizTrack: QuizTrack = {
    number,
    label: `"${unquoted((titleShort || title).replace(FEAT_GROUP_PATTERN, ''))}"`,
    isrc,
    artist,
    title,
    album,
    durationSec,
    rank,
    year,
    bpm: plausibleBpm(tempo?.bpm),
    key: tempo?.key ?? null,
    writers: musicbrainz?.writers ?? null,
    producers: musicbrainz?.producers ?? null,
    isCover,
    basedOn: musicbrainz?.basedOn ?? null,
    chorus,
    wiki: isCover === true ? null : quizWiki(foundData(enrichment?.wikipedia)),
  };

  return quizTrack;
}
