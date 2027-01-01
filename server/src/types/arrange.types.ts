import type { DYK_TIER } from '../consts/arrange.consts';
import type { Anchor } from './anchor.types';
import type { HiddenSong } from './guess.types';
import type { Comparison } from './place.types';
import type { CardFact, Finding, QuizTrack, Rng, StoredCard } from './templates.types';

export type DykTier = (typeof DYK_TIER)[keyof typeof DYK_TIER];

// touches: the song facts this text reveals, so the arranger can keep it from spoiling any card.
export interface DykCandidate {
  text: string;
  sourceUrl: string | null;
  tier: DykTier;
  touches: CardFact[];
  // Same key = same idea, however it is phrased; shown once per quiz. Defaults to the text.
  seenKey: string;
  // Same kind = same sort of line (e.g. every same-album link); shown once per quiz.
  kindKey?: string | undefined;
  // Real places the text names; a quiz names each one once.
  placeIds?: string[];
}

// rulesOut: option ids the clue eliminates; [] for swipe payoffs.
export interface Clue extends DykCandidate {
  tier: typeof DYK_TIER.clue;
  rulesOut: string[];
}

// finding null = an AI card: kept in place, never the payoff, no candidates of its own.
export interface ArrangeItem {
  stored: StoredCard;
  facts: CardFact[];
  finding: Finding | null;
}

export interface ArrangeContext {
  tracks: QuizTrack[];
  anchors: Anchor[];
  // Real places a distance can be held against.
  comparisons: Comparison[];
  // Every matched song of the playlist, not only the quiz's.
  playlistLengthsSec: number[];
  currentYear: number;
  rng: Rng;
  hidden: HiddenSong[];
}

// An arranged card with the did-you-know candidate that was picked for it.
export interface ArrangedItem {
  stored: StoredCard;
  facts: CardFact[];
  finding: Finding | null;
  chosen: DykCandidate | null;
}

export interface SourcedFact {
  text: string;
  sourceUrl: string;
}
