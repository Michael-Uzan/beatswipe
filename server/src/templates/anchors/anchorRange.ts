import { TEMPLATES } from '../../config/templates.config';
import { ANCHOR_KIND } from '../../consts/anchor.consts';
import type { Anchor, Measure } from '../../types/anchor.types';
import type { QuizTrack } from '../../types/templates.types';

export type PlaylistRanges = Map<string, { min: number; max: number }>;

// One-song and group measures of one unit have different spreads, so they get separate ranges.
// Extremes ("the longest song") are one song, though not a card option, so perTrack can't tell.
function rangeKey(measure: Measure): string {
  return `${measure.unit}|${measure.trackNumbers.length === 1}`;
}

export function playlistRanges(measures: Measure[]): PlaylistRanges {
  const ranges: PlaylistRanges = new Map();
  for (const measure of measures) {
    const seen = ranges.get(rangeKey(measure));
    ranges.set(rangeKey(measure), {
      min: Math.min(seen?.min ?? measure.value, measure.value),
      max: Math.max(seen?.max ?? measure.value, measure.value),
    });
  }

  return ranges;
}

export function anchorInRange(anchor: Anchor, measure: Measure, ranges: PlaylistRanges): boolean {
  const seen = ranges.get(rangeKey(measure));
  const low = anchor.range?.min ?? anchor.value;
  const high = anchor.range?.max ?? anchor.value;
  if (!seen || low === null || high === null) {
    return false;
  }

  return high >= seen.min && low <= seen.max;
}

// "Taylor Swift feat. X" still counts as Taylor Swift's.
export function aboutOwnArtist(anchor: Anchor, measure: Measure, tracks: QuizTrack[]): boolean {
  const owner = anchor.artist?.toLowerCase();
  if (!owner) {
    return false;
  }

  return tracks.some(
    (track) =>
      measure.trackIsrcs.includes(track.isrc) && track.artist.toLowerCase().includes(owner),
  );
}

// Amount anchors only make a close call: "3 songs vs a 3-minute round" is no question.
function closeCall(anchor: Anchor, measure: Measure): boolean {
  const low = anchor.range?.min ?? anchor.value;
  const high = anchor.range?.max ?? anchor.value;
  if (anchor.kind === ANCHOR_KIND.year || low === null || high === null) {
    return true;
  }
  const edge = Math.min(Math.max(measure.value, low), high);
  const { maxRatio } = TEMPLATES.anchors;

  return measure.value >= edge / maxRatio && measure.value <= edge * maxRatio;
}

export function usableMeasure(
  anchor: Anchor,
  measure: Measure,
  tracks: QuizTrack[],
  ranges: PlaylistRanges,
): boolean {
  const allowed =
    !aboutOwnArtist(anchor, measure, tracks) && anchorInRange(anchor, measure, ranges);

  return allowed && closeCall(anchor, measure);
}
