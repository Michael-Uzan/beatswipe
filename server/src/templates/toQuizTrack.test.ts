import { describe, expect, it } from 'vitest';

import { SOURCE_STATUS } from '../consts/enrich.consts';
import { hurtRecord } from '../enrich/enrichTrack.fixtures';
import type { TrackEnrichment } from '../types/enrich.types';
import type { TrackRecord } from '../types/store.types';
import { toQuizTrack } from './toQuizTrack';

const AT = new Date('2026-12-20T10:00:00Z');

const MB_DATA = {
  recordingId: 'r1',
  firstReleaseDate: '2002-11-05',
  writers: ['Trent Reznor'],
  producers: ['Rick Rubin'],
  isCover: true,
  basedOn: ['Hurt'],
};

// Invented text: tests never depend on real articles.
const WIKI = {
  pageTitle: 'Paper Boats (song)',
  url: 'https://en.wikipedia.org/wiki/Paper_Boats_(song)',
  extract:
    '"Paper Boats" is a song by an invented band. It was recorded in a barn. It was the first song played on the invented moon radio station.',
};

function enrichment(): TrackEnrichment {
  return {
    musicbrainz: {
      status: SOURCE_STATUS.found,
      at: AT,
      data: MB_DATA,
    },
    tempo: {
      status: SOURCE_STATUS.found,
      at: AT,
      data: { bpm: 94, key: { tonic: 'A', mode: 'minor' } },
    },
    lyrics: {
      status: SOURCE_STATUS.found,
      at: AT,
      data: {
        lrclibId: 1,
        instrumental: false,
        chorusQuote: 'paper boats on a river / carry my name away',
      },
    },
  };
}

function record(overrides: Partial<TrackRecord> = {}): TrackRecord {
  return {
    ...hurtRecord(),
    enrichment: enrichment(),
    releaseYear: { year: 2002, trusted: true },
    ...overrides,
  };
}

function withTempo(bpm: number): TrackRecord {
  const base = enrichment();
  const tempo = { status: SOURCE_STATUS.found, at: AT, data: { bpm, key: null } } as const;

  return record({ enrichment: { ...base, tempo } });
}

function withChorus(chorusQuote: string): TrackRecord {
  const base = enrichment();
  const data = { lrclibId: 1, instrumental: false, chorusQuote };

  return record({ enrichment: { ...base, lyrics: { status: SOURCE_STATUS.found, at: AT, data } } });
}

describe('toQuizTrack', () => {
  it('maps a fully enriched record to its quiz view', () => {
    const track = toQuizTrack(record(), 3);

    expect(track).toEqual({
      number: 3,
      label: '"Hurt"',
      isrc: 'USDJ20200650',
      artist: 'Johnny Cash',
      title: 'Hurt',
      album: 'American IV: The Man Comes Around',
      durationSec: 216,
      rank: 806548,
      year: 2002,
      bpm: 94,
      key: { tonic: 'A', mode: 'minor' },
      writers: ['Trent Reznor'],
      producers: ['Rick Rubin'],
      isCover: true,
      basedOn: ['Hurt'],
      chorus: ['paper boats on a river', 'carry my name away'],
      wiki: null,
    });
  });

  it('an untrusted year becomes unknown', () => {
    const untrusted = record({ releaseYear: { year: 1994, trusted: false } });

    expect(toQuizTrack(untrusted, 1).year).toBeNull();

    const { releaseYear: _unused, ...neverDated } = record();

    expect(toQuizTrack(neverDated, 1).year).toBeNull();
  });

  it('a reissue without a MusicBrainz date has no card year', () => {
    const base = enrichment();
    const notFound = { status: SOURCE_STATUS.notFound, at: AT };
    const reissue = record({
      title: 'My Immortal (Band Version)',
      releaseYear: { year: 2026, trusted: true },
      enrichment: { ...base, musicbrainz: notFound },
    });

    expect(toQuizTrack(reissue, 1).year).toBeNull();
  });

  it('a reissue with a MusicBrainz first release keeps its year', () => {
    const base = enrichment();
    const data = { ...MB_DATA, firstReleaseDate: '2003-03-04' };
    const musicbrainz = { status: SOURCE_STATUS.found, at: AT, data } as const;
    const reissue = record({
      title: 'My Immortal (Band Version)',
      releaseYear: { year: 2003, trusted: true },
      enrichment: { ...base, musicbrainz },
    });

    expect(toQuizTrack(reissue, 1).year).toBe(2003);
  });

  it('a bpm of 240 is treated as a half/double-time error', () => {
    expect(toQuizTrack(withTempo(240), 1).bpm).toBeNull();
    expect(toQuizTrack(withTempo(45), 1).bpm).toBeNull();
    expect(toQuizTrack(withTempo(200), 1).bpm).toBe(200);
    expect(toQuizTrack(withTempo(60), 1).bpm).toBe(60);
  });

  it("a cover keeps its own year and length, never the original's", () => {
    const track = toQuizTrack(record(), 1);

    expect(track.isCover).toBe(true);
    expect(track.year).toBe(2002);
    expect(track.durationSec).toBe(216);
  });

  it('a missing musicbrainz result leaves writers unknown, not empty', () => {
    const notFound = { status: SOURCE_STATUS.notFound, at: AT } as const;
    const missing = record({ enrichment: { ...enrichment(), musicbrainz: notFound } });
    const never = record({ enrichment: {} });

    for (const source of [missing, never]) {
      const track = toQuizTrack(source, 1);
      expect([track.writers, track.producers, track.isCover, track.basedOn]).toEqual([
        null,
        null,
        null,
        null,
      ]);
    }
  });

  it('keeps only the first two chorus lines', () => {
    const track = toQuizTrack(withChorus('one two / three four / five six'), 1);

    expect(track.chorus).toEqual(['one two', 'three four']);
  });

  it('an instrumental or chorus-less track has no chorus', () => {
    const base = enrichment();
    const data = { lrclibId: 1, instrumental: true, chorusQuote: null };
    const instrumental = record({
      enrichment: { ...base, lyrics: { status: SOURCE_STATUS.found, at: AT, data } },
    });

    expect(toQuizTrack(instrumental, 1).chorus).toBeNull();
    expect(toQuizTrack(withChorus('  '), 1).chorus).toBeNull();
  });

  it('a chorus over 25 words is dropped', () => {
    const long = Array.from({ length: 26 }, (_, i) => `w${String(i)}`).join(' ');

    expect(toQuizTrack(withChorus(long), 1).chorus).toBeNull();
  });

  it('cards name a song by its short title, never by playlist number', () => {
    const track = toQuizTrack(record({ title: 'Hurt (Live Edit)', titleShort: 'Hurt' }), 3);

    expect(track.label).toBe('"Hurt"');
  });

  it('a title that is already quoted gets one pair of quotes', () => {
    const track = toQuizTrack(record({ title: '"Heroes"', titleShort: '"Heroes"' }), 1);

    expect(track.label).toBe('"Heroes"');
  });

  it("a cover gets no Wikipedia facts (its article is the original's)", () => {
    const base = enrichment();
    const wikipedia = { status: SOURCE_STATUS.found, at: AT, data: WIKI } as const;

    expect(toQuizTrack(record({ enrichment: { ...base, wikipedia } }), 1).wiki).toBeNull();
  });

  it('an original keeps the hook sentences of its Wikipedia extract, with the link', () => {
    const base = enrichment();
    const original = { ...base.musicbrainz, data: { ...MB_DATA, isCover: false, basedOn: [] } };
    const wikipedia = { status: SOURCE_STATUS.found, at: AT, data: WIKI } as const;
    const track = toQuizTrack(
      record({ enrichment: { ...base, musicbrainz: original, wikipedia } as TrackEnrichment }),
      1,
    );

    expect(track.wiki?.url).toBe(WIKI.url);
    expect(track.wiki?.facts).toEqual([
      'It was the first song played on the invented moon radio station.',
    ]);
  });

  it('a featured artist is left out of the card name', () => {
    const track = toQuizTrack(record({ titleShort: 'Rain Over Me (feat. Invented Singer)' }), 1);

    expect(track.label).toBe('"Rain Over Me"');
  });

  describe('card years need MusicBrainz', () => {
    const notFound = { status: SOURCE_STATUS.notFound, at: AT } as const;

    function withDate(title: string, firstReleaseDate: string): TrackRecord {
      const data = { ...MB_DATA, firstReleaseDate };
      const musicbrainz = { status: SOURCE_STATUS.found, at: AT, data } as const;

      return record({
        title,
        releaseYear: { year: Number(firstReleaseDate.slice(0, 4)), trusted: true },
        enrichment: { ...enrichment(), musicbrainz },
      });
    }

    it('a Deezer-only year never reaches a card', () => {
      const deezerOnly = record({
        title: 'Angel',
        releaseYear: { year: 2019, trusted: true },
        enrichment: { ...enrichment(), musicbrainz: notFound },
      });

      expect(toQuizTrack(deezerOnly, 1).year).toBeNull();
    });

    it('a MusicBrainz first release gives the card year', () => {
      expect(toQuizTrack(withDate('Angel', '2000-08-08'), 1).year).toBe(2000);
    });

    it('a re-recording has no card year even with MusicBrainz', () => {
      const synthesis = withDate('Bring Me to Life (Synthesis)', '2017-11-10');
      const taylors = withDate("Love Story (Taylor's Version)", '2021-02-12');
      const curly = withDate('Love Story (Taylor\u2019s Version)', '2021-02-12');

      expect(toQuizTrack(synthesis, 1).year).toBeNull();
      expect(toQuizTrack(taylors, 1).year).toBeNull();
      expect(toQuizTrack(curly, 1).year).toBeNull();
    });
  });
});
