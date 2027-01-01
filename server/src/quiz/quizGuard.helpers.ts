import { loadAnchors } from '../config/anchors/loadAnchors';
import { loadPlaces } from '../config/places/loadPlaces';
import { DYK_TIER } from '../consts/arrange.consts';
import { FACT_KEY } from '../consts/templates.consts';
import { measuresOf } from '../templates/anchors/measuresOf';
import { buildComparisons } from '../places/buildComparisons';
import { sameFact } from '../templates/factsOf';
import type { Anchor } from '../types/anchor.types';
import type { ArrangedItem } from '../types/arrange.types';
import type { BuildQuizContext } from '../types/quiz.types';
import type { FactKey, QuizTrack } from '../types/templates.types';
import { buildQuizDetailed } from './buildQuiz';
import { GUARD_TRACKS } from './guard.fixtures';

export const SEEDS = Array.from({ length: 50 }, (_, index) => `guard-${index}`);
export const CURRENT_YEAR = 2026;
export const ANCHORS = loadAnchors({ approvedOnly: true });
export const LINK_SHARE = 0.2;
export const LINK_FLOOR = 2;
export const SHOWN_EXAMPLES = 4;
export const CLUE_SEEDS = Array.from({ length: 200 }, (_, index) => `r${index}`);
export const MIN_CLUE_RATE = 0.8;
export const MAX_RATIO = 2;

export interface Violation {
  seed: string;
  card: string;
  dyk: string;
  why: string;
}

export const COMPARISONS = buildComparisons(loadPlaces());

export function contextFor(tracks: QuizTrack[], seed: string): BuildQuizContext {
  const playlistLengthsSec = tracks.map((track) => track.durationSec);

  return {
    currentYear: CURRENT_YEAR,
    seed,
    anchors: ANCHORS,
    history: { recent: [] },
    comparisons: COMPARISONS,
    playlistLengthsSec,
    guesses: [],
  };
}

export function quizOf(seed: string): ArrangedItem[] {
  return buildQuizDetailed(GUARD_TRACKS, contextFor(GUARD_TRACKS, seed)).arranged;
}

export function sharesFact(item: ArrangedItem, other: ArrangedItem): boolean {
  return (
    item !== other && item.facts.some((fact) => other.facts.some((one) => sameFact(fact, one)))
  );
}

export function allCards(): { seed: string; item: ArrangedItem }[] {
  return SEEDS.flatMap((seed) => quizOf(seed).map((item) => ({ seed, item })));
}

export const CARDS = allCards();

export function violation(seed: string, item: ArrangedItem, why: string): Violation {
  const { card, reveal } = item.stored;

  return { seed, card: card.text, dyk: reveal.didYouKnow?.text ?? '', why };
}

export function report(rule: string, found: Violation[]): string {
  const sample = found.slice(0, SHOWN_EXAMPLES).map((one) => JSON.stringify(one, null, 1));

  return `${rule}: ${found.length} violations, e.g.\n${sample.join('\n')}`;
}

export function anchorOf(item: ArrangedItem): Anchor | null {
  return ANCHORS.find((anchor) => anchor.id === item.stored.anchorId) ?? null;
}

export function comparedUnit(item: ArrangedItem): string {
  return item.finding?.slots.unit ?? '';
}

// Per-track cards compare with per-track numbers; sums and gaps with group numbers.
export function comparedPerTrack(item: ArrangedItem): boolean {
  const label = item.finding?.slots.measure;
  const group = measuresOf(GUARD_TRACKS, CURRENT_YEAR).find(
    (measure) => measure.label === label && measure.unit === comparedUnit(item),
  );

  return group ? group.trackNumbers.length === 1 : true;
}

// The playlist's own min-max for the anchor's kind, the unit and per-track/group the card compared.
export function playlistRange(
  anchor: Anchor,
  unit: string,
  perTrack: boolean,
): { min: number; max: number } {
  const values = measuresOf(GUARD_TRACKS, CURRENT_YEAR)
    .filter(
      (measure) =>
        measure.kind === anchor.kind &&
        measure.unit === unit &&
        (measure.trackNumbers.length === 1) === perTrack,
    )
    .map((measure) => measure.value);

  return { min: Math.min(...values), max: Math.max(...values) };
}

export function anchorInRange(anchor: Anchor, item: ArrangedItem): boolean {
  const { min, max } = playlistRange(anchor, comparedUnit(item), comparedPerTrack(item));
  const low = anchor.range?.min ?? anchor.value ?? 0;
  const high = anchor.range?.max ?? anchor.value ?? 0;

  return high >= min && low <= max;
}

// The song numbers a card compares: the named measure (swipe) or each option's own track (choice).
export function comparedMeasures(item: ArrangedItem): number[] {
  const finding = item.finding;
  const unit = comparedUnit(item);
  const all = measuresOf(GUARD_TRACKS, CURRENT_YEAR).filter((measure) => measure.unit === unit);
  const named = all.filter((measure) => measure.label === finding?.slots.measure);
  const own = all.filter(
    (measure) =>
      measure.trackNumbers.length === 1 &&
      measure.trackNumbers.every((number) => finding?.trackNumbers.includes(number)),
  );

  return (finding?.slots.measure ? named : own).map((measure) => measure.value);
}

export function nearEdge(anchor: Anchor, value: number): number {
  const low = anchor.range?.min ?? anchor.value ?? 0;
  const high = anchor.range?.max ?? anchor.value ?? 0;

  return Math.min(Math.max(value, low), high);
}

export function withinRatio(anchor: Anchor, value: number): boolean {
  const edge = nearEdge(anchor, value);

  return value >= edge / MAX_RATIO && value <= edge * MAX_RATIO;
}

export function valueOfFact(track: QuizTrack, fact: FactKey): string {
  const values: Partial<Record<FactKey, string>> = {
    [FACT_KEY.year]: String(track.year),
    [FACT_KEY.album]: track.album,
    [FACT_KEY.artist]: track.artist,
    [FACT_KEY.key]: `${track.key?.tonic}${track.key?.mode}`,
  };

  return values[fact] ?? '';
}

export function trackHolders(fact: FactKey, shared: string): number {
  return GUARD_TRACKS.filter((track) => valueOfFact(track, fact) === shared).length;
}

export function commonLink(item: ArrangedItem): number | null {
  const { chosen } = item;
  const touch = chosen?.touches[0];
  const track = GUARD_TRACKS.find((one) => one.number === touch?.trackNumber);
  if (chosen?.tier !== DYK_TIER.playlistLink || !touch || !track) {
    return null;
  }

  return trackHolders(touch.key, valueOfFact(track, touch.key));
}
