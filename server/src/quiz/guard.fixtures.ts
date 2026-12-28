import { KEY_MODE } from '../consts/enrich.consts';
import type { MusicalKey } from '../types/enrich.types';
import type { QuizTrack } from '../types/templates.types';
import { hurtRecord } from '../enrich/enrichTrack.fixtures';
import { quizTrack } from '../templates/checks/checks.fixtures';
import { toQuizTrack } from '../templates/toQuizTrack';

export const GUARD_ARTIST = 'Taylor Swift';

type Spec = [title: string, album: string, year: number, durationSec: number, key?: MusicalKey];

function key(tonic: string, mode: MusicalKey['mode']): MusicalKey {
  return { tonic, mode };
}

const { major, minor } = KEY_MODE;

const SPECS: Spec[] = [
  ['Tim McGraw', 'Taylor Swift', 2006, 233, key('D', major)],
  ['Our Song', 'Taylor Swift', 2006, 204, key('D', major)],
  ['Teardrops on My Guitar', 'Taylor Swift', 2006, 179],
  ['Love Story', 'Fearless', 2008, 235, key('D', major)],
  ['You Belong with Me', 'Fearless', 2008, 232, key('G', major)],
  ['Fifteen', 'Fearless', 2008, 294],
  ['Mean', 'Speak Now', 2010, 237, key('A', major)],
  ['Mine', 'Speak Now', 2010, 231],
  ['Back to December', 'Speak Now', 2010, 294, key('A', major)],
  ['Shake It Off', '1989', 2014, 219, key('G', major)],
  ['Blank Space', '1989', 2014, 231, key('F', major)],
  ['Style', '1989', 2014, 231, key('D', minor)],
  ['Bad Blood', '1989', 2014, 211, key('A#', minor)],
  ['Wildest Dreams', '1989', 2014, 220],
  ['Delicate', 'reputation', 2017, 232, key('A', minor)],
  ['Call It What You Want', 'reputation', 2017, 203, key('D', major)],
  ["Don't Blame Me", 'reputation', 2017, 236, key('A', minor)],
  ['august', 'folklore', 2020, 261, key('F', major)],
  ['Fortnight', 'The Tortured Poets Department', 2024, 228, key('C', major)],
];

// Invented lines only: the repo is public and real lyrics are copyrighted.
const CHORUSES: Record<string, string[]> = {
  'Love Story': ['Paper boats on a Sunday river', "Don't you let the water win"],
  'Shake It Off': ['Knocking on the red door', 'Waiting with my hands in the rain'],
  Delicate: ['Hold the lantern high tonight', 'Love is the only map'],
};

const WIKI: Record<string, string[]> = {
  'Love Story': ['It lifted the album "Fearless", which won Album of the Year in 2010.'],
  'Shake It Off': ['It topped the Billboard Hot 100 for four weeks.'],
  august: ['It was performed live at the Grammy Awards in 2021.'],
};

// Names another version of a playlist song, so a based-on card has a tempting wrong answer.
const BASED_ON: Record<string, string[]> = {
  Fifteen: ["Love Story (Taylor's Version)"],
};

function trackFrom([title, album, year, durationSec, trackKey]: Spec, index: number): QuizTrack {
  const wikiFacts = WIKI[title];

  return quizTrack(index + 1, {
    artist: GUARD_ARTIST,
    title,
    album,
    year,
    durationSec,
    key: trackKey ?? null,
    chorus: CHORUSES[title] ?? null,
    wiki: wikiFacts ? { url: 'https://en.wikipedia.org/wiki/Example', facts: wikiFacts } : null,
    basedOn: BASED_ON[title] ?? [],
    rank: 900_000 - index * 20_000,
  });
}

// A reissue whose Deezer year is the reissue's, with no MusicBrainz date to vouch for it.
export const REISSUE_NUMBER = SPECS.length + 1;

const REISSUE_TRACK = toQuizTrack(
  {
    ...hurtRecord(),
    isrc: 'GUARDREISSUE',
    title: 'Love Story (Band Version)',
    titleShort: 'Love Story (Band Version)',
    artist: GUARD_ARTIST,
    album: 'Fearless',
    releaseYear: { year: 2026, trusted: true },
  },
  REISSUE_NUMBER,
);

// A plain Deezer-only date (no MusicBrainz): the card year stays unknown.
export const DEEZER_ONLY_NUMBER = SPECS.length + 2;

const DEEZER_ONLY_TRACK = toQuizTrack(
  {
    ...hurtRecord(),
    isrc: 'GUARDDEEZER',
    title: 'Lover',
    titleShort: 'Lover',
    artist: GUARD_ARTIST,
    album: 'Lover',
    releaseYear: { year: 2019, trusted: true },
  },
  DEEZER_ONLY_NUMBER,
);

export const UNDATED_NUMBERS = [REISSUE_NUMBER, DEEZER_ONLY_NUMBER];

// One artist, 19 songs over 2006-2024 plus two undated tracks; "1989" holds five of them.
export const GUARD_TRACKS: QuizTrack[] = [
  ...SPECS.map(trackFrom),
  REISSUE_TRACK,
  DEEZER_ONLY_TRACK,
];
