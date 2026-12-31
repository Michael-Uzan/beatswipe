import { KEY_MODE } from '../consts/enrich.consts';
import { quizTrack } from '../templates/checks/checks.fixtures';
import type { MusicalKey } from '../types/enrich.types';
import type { QuizTrack } from '../types/templates.types';

type Spec = [
  title: string,
  artist: string,
  year: number,
  durationSec: number,
  bpm: number,
  key: MusicalKey,
];

function key(tonic: string, mode: MusicalKey['mode']): MusicalKey {
  return { tonic, mode };
}

const { major, minor } = KEY_MODE;

// Invented songs, artists and lines: several artists, 1964-2023.
const WIDE_SPECS: Spec[] = [
  ['Copper Kettle Waltz', 'The Marlows', 1964, 142, 92, key('C', major)],
  ['Harbour Lights Again', 'The Marlows', 1967, 168, 118, key('A', minor)],
  ['Gravel Road Queen', 'June Aldana', 1971, 254, 104, key('G', major)],
  ['Midnight Ferry', 'June Aldana', 1975, 312, 76, key('D', major)],
  ['Neon Orchard', 'Paper Atlas', 1979, 221, 124, key('E', minor)],
  ['Static Summer', 'Paper Atlas', 1983, 236, 132, key('A', major)],
  ['Glass Elevator', 'Vera Holt', 1987, 263, 108, key('F', major)],
  ['Satellite Kids', 'Vera Holt', 1992, 198, 168, key('A', major)],
  ['Low Tide Radio', 'Cobalt Fields', 1996, 287, 88, key('D', minor)],
  ['Second Hand Sun', 'Cobalt Fields', 2001, 213, 140, key('G', major)],
  ['Telephone Garden', 'Mira Sol', 2006, 204, 100, key('B', minor)],
  ['Cardboard Crown', 'Mira Sol', 2011, 189, 128, key('C', major)],
  ['Velvet Antenna', 'Night Cartography', 2015, 247, 112, key('E', major)],
  ['Slow Comet', 'Night Cartography', 2019, 176, 96, key('F', minor)],
  ['Paper Weather', 'Ilan Brook', 2023, 158, 150, key('D', major)],
];

const CHORUSES: Record<string, string[]> = {
  'Midnight Ferry': ['Row me over the sleeping water', 'Leave the lantern on the shore'],
  'Static Summer': ['Turn the dial until the morning', 'Summer hiding in the noise'],
  'Telephone Garden': ['Call me where the roses listen', 'Every wire is in bloom'],
};

function wideTrack(spec: Spec, index: number): QuizTrack {
  const [title, artist, year, durationSec, bpm, trackKey] = spec;

  return quizTrack(index + 1, {
    title,
    artist,
    album: `${artist} Collected`,
    year,
    durationSec,
    bpm,
    key: trackKey,
    chorus: CHORUSES[title] ?? null,
    rank: 850_000 - index * 37_000,
  });
}

export const WIDE_TRACKS: QuizTrack[] = WIDE_SPECS.map(wideTrack);

// The smallest playlist a quiz is built from.
export const SMALL_TRACKS: QuizTrack[] = [0, 2, 3, 5, 6, 8, 9, 10, 12, 14].map((source, index) =>
  wideTrack(WIDE_SPECS[source] as Spec, index),
);

// No key, year or tempo anywhere: only names, albums, lengths, ranks, credits and lines are left.
export const BARE_TRACKS: QuizTrack[] = WIDE_SPECS.map(([title, artist, , durationSec], index) =>
  quizTrack(index + 1, {
    title,
    artist,
    album: `${artist} Collected`,
    durationSec,
    rank: 850_000 - index * 37_000,
    writers: index % 3 === 0 ? [artist, 'Noa Penrose'] : [artist],
    producers: index % 4 === 0 ? ['Noa Penrose'] : [`Producer ${index}`],
    isCover: index % 5 === 0,
    basedOn: index === 1 ? ['Copper Kettle Waltz (Reprise)'] : [],
    chorus: CHORUSES[title] ?? null,
  }),
);
