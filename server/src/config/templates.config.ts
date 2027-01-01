import { CHECK_ID } from '../consts/templates.consts';
import type { CheckId } from '../types/templates.types';

// Words that mark a re-release or re-recording when they sit in brackets or after " - ".
export const REISSUE_TAGS = [
  'version',
  'remaster',
  'remastered',
  're-record',
  're-recorded',
  'anniversary',
  'deluxe',
  'live',
  'synthesis',
  'radio edit',
  'edit',
  'mono',
  'stereo',
];

// Words that mark a re-recording; its MusicBrainz date is the new recording's, so no card year.
export const RERECORD_TAGS = [
  're-record',
  're-recorded',
  'synthesis',
  "taylor's version",
  'taylor\u2019s version',
];

export const TEMPLATES = {
  // Checks that ask two sides of one idea share a family; a quiz shows one card per family.
  checkFamilies: {
    [CHECK_ID.djMix]: 'djMix',
    [CHECK_ID.dancefloorStops]: 'djMix',
    [CHECK_ID.parent]: 'age',
    [CHECK_ID.siblings]: 'age',
    [CHECK_ID.oldest]: 'yearExtreme',
    [CHECK_ID.newest]: 'yearExtreme',
    [CHECK_ID.longest]: 'lengthExtreme',
    [CHECK_ID.shortest]: 'lengthExtreme',
    [CHECK_ID.mostPopular]: 'rank',
    [CHECK_ID.hiddenGem]: 'rank',
  } as Partial<Record<CheckId, string>>,
  cardsPerQuiz: 10,
  // Index = number of guess cards; the rest of the quiz is filled with these.
  cardMixes: [
    { cards: 10, formats: { swipe: 5, single: 3, multi: 2 } },
    { cards: 9, formats: { swipe: 5, single: 2, multi: 2 } },
    { cards: 8, formats: { swipe: 4, single: 2, multi: 2 } },
    { cards: 7, formats: { swipe: 3, single: 2, multi: 2 } },
  ],
  maxAnchorCards: 3,
  maxCardsPerTrack: 3,
  maxCardsPerTopic: 3,
  nearMissCards: { min: 2, max: 3 },
  recentQuizzesToSkip: 7,
  minQuizTracks: 10,
  quizTtlDays: 7,
  chorusMaxLines: 2,
  optionsPerCard: 4,
  // How often a multi card asks for all four, so two isn't a safe guess.
  multi: { allCorrectShare: 0.2 },
  // Wrong options by mode, so naming the mode leaves two standing.
  whichKey: { sameModeWrong: 1, otherModeWrong: 2 },
  maxPairsPerCheck: 10,
  release: {
    laterYears: 10,
    decadeNearEdgeYears: 2,
    drinkingAgeUs: 21,
    legalAgeSkipYears: 1,
    parentGap: { statedYears: 23, trueFrom: 26, falseFrom: 14, falseUpTo: 20 },
    siblingsGap: { trueUpTo: 3, falseFrom: 6, falseUpTo: 12 },
    generationEdgeSkipYears: 1,
    // Pew Research Center birth-year ranges.
    generations: [
      { name: 'Baby Boomer', from: 1946, to: 1964 },
      { name: 'Gen X', from: 1965, to: 1980 },
      { name: 'Millennial', from: 1981, to: 1996 },
      { name: 'Gen Z', from: 1997, to: 2012 },
    ],
  },
  bpm: {
    min: 60,
    max: 200,
    runAbove: 150,
    cpr: { min: 100, max: 120 },
    house: { min: 120, max: 130 },
  },
  arrange: { linkMaxShare: 0.2, linkMinCount: 2 },
  tuningNote: { tonic: 'A' },
  anchors: {
    soundMetresPerSec: 343,
    walkingKmPerHour: 5,
    runningKmPerHour: 10,
    drivingKmPerHour: 100,
    tracksBackToBack: 3,
    maxGapPairs: 10,
    ratioMargin: 0.1,
    minFitsTimes: 2,
    maxRatio: 2,
  },
  credits: { manyWriters: 4, footballTeamPlayers: 11, namedWriters: 6 },
  lyrics: {
    blankMinLetters: 4,
    sharedBlankMaxChoruses: 3,
    // A wrong word this close to the answer's length passes for "similar".
    wrongWordLengthGap: 2,
    // Below this a cut suffix leaves no word: "thing" is not a form of "th".
    shortestStem: 3,
    // Shorter titles must be sung exactly: one typo turns "Mine" into "time", "line" and "fine".
    titleTypoMinLetters: 6,
  },
  // Kinds that get one seat (when a fresh one fits) right after the multi cards.
  seatFirstChecks: [CHECK_ID.sharedBlank] as CheckId[],
  margins: {
    years: 0,
    durationSec: 10,
    durationRatio: 0.1,
    bpm: 3,
    runBpm: 5,
    rankRatio: 0.2,
    longestGapSec: 10,
    rangeOutsideRatio: 0.1,
    djMixSmoothPct: 3,
    djMixFalsePct: 8,
    dancefloorStopPct: 15,
    dancefloorFalsePct: 5,
  },
  falseShift: {
    obvious: { years: 10, bpm: 30, durationSec: 60 },
    near: { years: [2, 4], bpm: [8, 15], durationSec: [20, 40] },
  },
} as const;
