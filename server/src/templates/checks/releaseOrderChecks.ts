import { TOPIC } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { CHECK_ID, DIFFICULTY, FACT_KEY } from '../../consts/templates.consts';
import type { CheckContext, CheckId, Finding, QuizTrack } from '../../types/templates.types';
import type { DatedTrack, SongFindingInput } from './checks.utils';
import { extremeFindings } from './extremeFindings';
import {
  datedTracks,
  samplePairs,
  singleAnswer,
  songFinding,
  swipeAnswer,
  trackLabel,
} from './checks.utils';

type ReleaseBase = Omit<SongFindingInput, 'answer' | 'slots'>;

const TRACKS_IN_ORDER = 3;
const PERMUTATIONS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

function releaseFinding(checkId: CheckId, tracks: DatedTrack[]): ReleaseBase {
  return { checkId, topic: TOPIC.releaseHistory, tracks, usedFacts: [FACT_KEY.year] };
}

export function oldestNewest(ctx: CheckContext): Finding[] {
  const dated = datedTracks(ctx.tracks);
  // "The oldest here" covers the whole playlist: skip it when any year is unknown.
  if (dated.length < ctx.tracks.length) {
    return [];
  }
  const oldestFirst = [...dated].sort((a, b) => a.year - b.year);
  const newestFirst = [...oldestFirst].reverse();

  const shared = {
    topic: TOPIC.releaseHistory,
    usedFacts: [FACT_KEY.year],
    clearWinner: (top: QuizTrack, runnerUp: QuizTrack): boolean => top.year !== runnerUp.year,
    valueOf: (track: QuizTrack): string => String(track.year),
  };

  return [
    ...extremeFindings({ ...shared, checkId: CHECK_ID.oldest, sorted: oldestFirst }, ctx.rng),
    ...extremeFindings({ ...shared, checkId: CHECK_ID.newest, sorted: newestFirst }, ctx.rng),
  ];
}

function orderLabel(tracks: DatedTrack[], order: number[]): string {
  return order
    .flatMap((index) => tracks[index] ?? [])
    .map(trackLabel)
    .join(' → ');
}

export function orderOfThree(ctx: CheckContext): Finding[] {
  const shuffled = ctx.rng.shuffle(datedTracks(ctx.tracks));
  const findings: Finding[] = [];
  for (let start = 0; start + TRACKS_IN_ORDER <= shuffled.length; start += TRACKS_IN_ORDER) {
    const group = shuffled.slice(start, start + TRACKS_IN_ORDER);
    if (new Set(group.map((track) => track.year)).size < TRACKS_IN_ORDER) {
      continue;
    }
    const sorted = [...group].sort((a, b) => a.year - b.year);
    const correct = orderLabel(
      group,
      [0, 1, 2].map((index) => group.indexOf(sorted[index] as DatedTrack)),
    );
    const wrong = PERMUTATIONS.map((order) => orderLabel(group, order)).filter(
      (label) => label !== correct,
    );
    const answer = singleAnswer(correct, wrong, ctx.rng);
    const slots = Object.fromEntries(
      group.map((track, index) => [`track${index + 1}`, trackLabel(track)]),
    );
    if (answer) {
      findings.push(
        songFinding({ ...releaseFinding(CHECK_ID.orderOfThree, group), answer, slots }),
      );
    }
  }

  return findings.slice(0, TEMPLATES.maxPairsPerCheck);
}

export function tenYearsLater(ctx: CheckContext): Finding[] {
  const { laterYears } = TEMPLATES.release;
  const findings: Finding[] = [];
  for (const pair of samplePairs(datedTracks(ctx.tracks), ctx.rng)) {
    const [older, newer] = [...pair].sort((a, b) => a.year - b.year) as [DatedTrack, DatedTrack];
    if (older.year === newer.year || older.year + laterYears === newer.year) {
      continue;
    }
    const slots = {
      trackA: trackLabel(older),
      trackB: trackLabel(newer),
      years: String(laterYears),
    };
    const answer = swipeAnswer(older.year + laterYears < newer.year);
    findings.push(
      songFinding({ ...releaseFinding(CHECK_ID.tenYearsLater, [older, newer]), answer, slots }),
    );
  }

  return findings;
}

function decadeLabel(decade: number): string {
  const shortForm = decade >= 1910 && decade < 2000;

  return shortForm ? `${decade % 100}s` : `${decade}s`;
}

export function decadeSong(ctx: CheckContext): Finding[] {
  const nearEdge = TEMPLATES.release.decadeNearEdgeYears;

  return datedTracks(ctx.tracks).flatMap((track) => {
    const decade = Math.floor(track.year / 10) * 10;
    const base = releaseFinding(CHECK_ID.decadeSong, [track]);
    const claim = (claimed: number, truth: boolean, distance: number): Finding =>
      songFinding({
        ...base,
        answer: swipeAnswer(truth),
        slots: { track: trackLabel(track), decade: decadeLabel(claimed) },
        difficulty: !truth && distance <= nearEdge ? DIFFICULTY.near : DIFFICULTY.obvious,
      });

    return [
      claim(decade, true, 0),
      claim(decade + 10, false, decade + 10 - track.year),
      claim(decade - 10, false, track.year - decade + 1),
    ];
  });
}
