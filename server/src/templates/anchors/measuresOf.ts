import { ANCHOR_KIND } from '../../consts/anchor.consts';
import { TEMPLATES } from '../../config/templates.config';
import type { Anchor, Measure, MeasureSpec } from '../../types/anchor.types';
import type { CheckContext, QuizTrack } from '../../types/templates.types';
import { withArtistLabels } from '../labelTracks';
import { datedTracks, listLabels, trackLabel } from '../checks/checks.utils';
import {
  AGE,
  DURATION,
  GAP,
  MINUTES,
  SOUND,
  TEMPO,
  WALK,
  WRITERS,
  YEAR,
} from './measureSpecs.consts';

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const METRES_PER_KM = 1000;

function measure(
  spec: MeasureSpec,
  value: number,
  label: string,
  tracks: QuizTrack[],
  perTrack: boolean,
): Measure {
  const result: Measure = {
    ...spec,
    value,
    label,
    perTrack,
    trackNumbers: tracks.map((track) => track.number),
    trackIsrcs: tracks.map((track) => track.isrc),
  };

  return result;
}

// Deezer sends 0 for an unknown length, which is not a 0:00 song.
function hasLength(track: QuizTrack): boolean {
  return track.durationSec > 0;
}

function perTrack(track: QuizTrack, currentYear: number): Measure[] {
  const { soundMetresPerSec, walkingKmPerHour } = TEMPLATES.anchors;
  const label = trackLabel(track);
  const one = (spec: MeasureSpec, value: number): Measure =>
    measure(spec, value, label, [track], true);
  const seconds = track.durationSec;
  const walkingPerSec = (walkingKmPerHour * METRES_PER_KM) / SECONDS_PER_HOUR;
  const lengths: Measure[] = hasLength(track)
    ? [
        one(DURATION, seconds),
        one(MINUTES, Math.floor(seconds / SECONDS_PER_MINUTE)),
        one(SOUND, Math.round(seconds * soundMetresPerSec)),
        one(WALK, Math.round(seconds * walkingPerSec)),
      ]
    : [];
  const maybe: (Measure | null)[] = [
    track.year === null ? null : one(YEAR, track.year),
    track.year === null ? null : one(AGE, currentYear - track.year),
    track.bpm === null ? null : one(TEMPO, track.bpm),
    track.writers === null || track.writers.length === 0
      ? null
      : one(WRITERS, track.writers.length),
  ];

  return [...lengths, ...maybe.filter((item): item is Measure => item !== null)];
}

function extremes(
  spec: MeasureSpec,
  tracks: QuizTrack[],
  total: number,
  valueOf: (track: QuizTrack) => number,
  names: [string, string],
): Measure[] {
  // "The oldest song here" is about the whole playlist: one track left out makes it a guess.
  if (tracks.length < total) {
    return [];
  }
  const sorted = [...tracks].sort((a, b) => valueOf(a) - valueOf(b));
  const low = sorted[0];
  const high = sorted[sorted.length - 1];
  if (!low || !high || low === high) {
    return [];
  }

  return [
    measure(spec, valueOf(low), names[0], [low], false),
    measure(spec, valueOf(high), names[1], [high], false),
  ];
}

function groupDurations(tracks: QuizTrack[]): Measure[] {
  const allKnown = tracks.every(hasLength);
  const size = TEMPLATES.anchors.tracksBackToBack;
  const sum = (group: QuizTrack[]): number =>
    group.reduce((total, track) => total + track.durationSec, 0);
  const backToBack: Measure[] = [];
  for (let start = 0; start + size <= tracks.length; start += size) {
    const group = tracks.slice(start, start + size);
    if (!group.every(hasLength)) {
      continue;
    }
    const label = `${listLabels(group)} back to back`;
    backToBack.push(measure(DURATION, sum(group), label, group, false));
  }
  const whole =
    allKnown && tracks.length > 0
      ? [measure(DURATION, sum(tracks), 'this whole playlist', tracks, false)]
      : [];

  return [...backToBack, ...whole];
}

function yearGaps(tracks: QuizTrack[]): Measure[] {
  const dated = datedTracks(tracks);
  const gaps: Measure[] = [];
  for (let i = 0; i + 1 < dated.length && gaps.length < TEMPLATES.anchors.maxGapPairs; i++) {
    const [a, b] = [dated[i], dated[i + 1]];
    if (a && b && a.year !== b.year) {
      const label = `the gap between ${trackLabel(a)} and ${trackLabel(b)}`;
      gaps.push(measure(GAP, Math.abs(a.year - b.year), label, [a, b], false));
    }
  }

  return gaps;
}

function durationOf(track: QuizTrack): number {
  return track.durationSec;
}

// Every song-side number an anchor can be compared with.
export function measuresOf(tracks: QuizTrack[], currentYear: number): Measure[] {
  const inOrder = [...tracks].sort((a, b) => a.number - b.number);
  const lengthNames: [string, string] = ['the shortest song here', 'the longest song here'];
  const yearNames: [string, string] = ['the oldest song here', 'the newest song here'];

  return [
    ...inOrder.flatMap((track) => perTrack(track, currentYear)),
    ...extremes(DURATION, inOrder.filter(hasLength), inOrder.length, durationOf, lengthNames),
    ...extremes(YEAR, datedTracks(inOrder), inOrder.length, (track) => track.year ?? 0, yearNames),
    ...groupDurations(inOrder),
    ...yearGaps(inOrder),
  ];
}

// Only a birth-year anchor names each song's artist, so "younger than Taylor Swift" is never about the wrong person.
export function measuresFor(ctx: CheckContext, anchor: Anchor): Measure[] {
  const namesArtist = Boolean(anchor.artist) && anchor.kind === ANCHOR_KIND.year;
  const tracks = namesArtist ? withArtistLabels(ctx.tracks) : ctx.tracks;

  return measuresOf(tracks, ctx.currentYear);
}
