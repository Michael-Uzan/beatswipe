import { KEY_MODE } from '../../consts/enrich.consts';
import type { MusicalKey } from '../../types/enrich.types';
import type { QuizTrack } from '../../types/templates.types';
import { INVENTED_CHORUSES } from '../checks/chorus.fixtures';
import { quizTrack } from '../checks/checks.fixtures';

function major(tonic: string): MusicalKey {
  return { tonic, mode: KEY_MODE.major };
}

function minor(tonic: string): MusicalKey {
  return { tonic, mode: KEY_MODE.minor };
}

const FOOTBALL_SQUAD = Array.from({ length: 12 }, (_, index) => `Player ${index + 1}`);

// Invented songs built so almost every check fires: relatives (C/Am), a smooth mix (G 128 → Em 127),
// a cover, a title track, one album shared, an artist three times, two "thunder" choruses.
export const RICH_TRACKS: QuizTrack[] = [
  quizTrack(1, {
    artist: 'Ann Lee',
    title: 'Paper Boats',
    album: 'Harbour',
    year: 1965,
    bpm: 110,
    key: major('C'),
    writers: ['Ann Lee'],
    producers: ['Max Hall'],
    isCover: false,
    chorus: INVENTED_CHORUSES.sunday ?? null,
    rank: 900_000,
    durationSec: 180,
  }),
  quizTrack(2, {
    artist: 'Bo Dean',
    title: 'Lantern',
    year: 1972,
    bpm: 125,
    key: minor('A'),
    writers: ['Bo Dean', 'Cy Moss', 'Di Park', 'Ed Fox'],
    producers: ['Max Hall'],
    isCover: false,
    chorus: INVENTED_CHORUSES.loveLove ?? null,
    rank: 50_000,
    durationSec: 240,
  }),
  quizTrack(3, {
    artist: 'Choir Nine',
    title: 'Big Room',
    year: 1980,
    bpm: 160,
    key: major('G'),
    writers: ['Cy Moss', ...FOOTBALL_SQUAD],
    isCover: false,
    chorus: INVENTED_CHORUSES.loveOnce ?? null,
    rank: 300_000,
    durationSec: 200,
  }),
  quizTrack(4, {
    artist: 'Dee Ray',
    title: 'Red Door',
    year: 1988,
    bpm: 128,
    key: major('G'),
    writers: ['Dee Ray'],
    isCover: false,
    rank: 250_000,
    durationSec: 205,
  }),
  quizTrack(5, {
    artist: 'Eve Stone',
    title: 'Old Song Again',
    year: 1994,
    bpm: 127,
    key: minor('E'),
    writers: ['Someone Else'],
    isCover: true,
    basedOn: ['Old Song'],
    chorus: INVENTED_CHORUSES.redDoor ?? null,
    rank: 700_000,
    durationSec: 210,
  }),
  quizTrack(6, {
    artist: 'Fay Moon',
    title: 'Sixth',
    album: 'Sixth',
    year: 1999,
    bpm: 90,
    key: major('D'),
    writers: ['Fay Moon'],
    isCover: false,
    chorus: INVENTED_CHORUSES.tinyWords ?? null,
    rank: 400_000,
    durationSec: 230,
  }),
  quizTrack(7, {
    artist: 'Gus Hart',
    title: 'Thunder Road Song',
    album: 'Storm',
    year: 2003,
    bpm: 95,
    key: major('F'),
    chorus: INVENTED_CHORUSES.thunderRoad ?? null,
    rank: 200_000,
    durationSec: 260,
  }),
  quizTrack(8, {
    artist: 'Gus Hart',
    title: 'Thunder Sea',
    album: 'Storm',
    year: 2008,
    bpm: 140,
    key: minor('D'),
    chorus: INVENTED_CHORUSES.thunderSea ?? null,
    rank: 600_000,
    durationSec: 190,
  }),
  quizTrack(9, {
    artist: 'Ivy Cole',
    title: 'Ninth',
    year: 2012,
    bpm: 75,
    key: major('E'),
    chorus: INVENTED_CHORUSES.manyWords ?? null,
    rank: 100_000,
    durationSec: 170,
  }),
  quizTrack(10, {
    artist: 'Ivy Cole',
    title: 'Tenth',
    year: 2016,
    bpm: 180,
    key: minor('B'),
    chorus: INVENTED_CHORUSES.gardenWall ?? null,
    rank: 800_000,
    durationSec: 300,
  }),
  quizTrack(11, {
    artist: 'Ivy Cole feat. Jo',
    title: 'Eleventh',
    year: 2020,
    chorus: INVENTED_CHORUSES.tenWords ?? null,
    rank: 1_500_000,
    durationSec: 150,
  }),
  quizTrack(12, {
    artist: 'Kai Lund',
    title: 'Twelfth',
    year: 2024,
    bpm: 65,
    key: major('A'),
    chorus: ['Seven candles on a Monday', 'Counting down the hours'],
    rank: 10_000,
    durationSec: 220,
  }),
];
