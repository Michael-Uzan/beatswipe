import type {
  AnchorWorld,
  CARD_FORMAT,
  CardFormat,
  CardOption,
  QuizCard,
  Reveal,
  RevealNote,
  Topic,
} from '@beatswipe/shared';

import type { CHECK_ID, DIFFICULTY, FACT_KEY, SHIFT_KIND } from '../consts/templates.consts';
import type { Anchor, Comparison, MeasureUnit } from './anchor.types';
import type { MusicalKey } from './enrich.types';
import type { GuessAnswer, SongFacts } from './guess.types';

// One normalized view of an enriched track: null always means "unknown".
export interface QuizWiki {
  url: string;
  // Hook sentences from the article, strongest first (never the opening definition).
  facts: string[];
}

export interface QuizTrack {
  number: number;
  // What cards call the song: '"Zombie"' — players don't know playlist numbers.
  label: string;
  isrc: string;
  artist: string;
  title: string;
  album: string;
  durationSec: number;
  rank: number;
  year: number | null;
  bpm: number | null;
  key: MusicalKey | null;
  writers: string[] | null;
  producers: string[] | null;
  isCover: boolean | null;
  basedOn: string[] | null;
  chorus: string[] | null;
  wiki: QuizWiki | null;
}

export interface Rng {
  next: () => number;
  int: (maxExclusive: number) => number;
  pick: <T>(items: readonly T[]) => T;
  shuffle: <T>(items: readonly T[]) => T[];
}

export interface FingerprintSource {
  checkId: string;
  trackIsrcs: readonly string[];
  anchorId: string | null;
  // What the card asks about, when the same songs can carry different questions.
  subject?: string;
}

export type CheckId = (typeof CHECK_ID)[keyof typeof CHECK_ID];

export type Difficulty = (typeof DIFFICULTY)[keyof typeof DIFFICULTY];

export type FactKey = (typeof FACT_KEY)[keyof typeof FACT_KEY];

export interface CardFact {
  trackNumber: number;
  key: FactKey;
}

export type ShiftKind = (typeof SHIFT_KIND)[keyof typeof SHIFT_KIND];

export interface CheckContext {
  tracks: QuizTrack[];
  currentYear: number;
  rng: Rng;
  anchors: Anchor[];
}

export type CardAnswer =
  | { format: typeof CARD_FORMAT.swipe; truth: boolean }
  | { format: typeof CARD_FORMAT.single; options: CardOption[]; correctId: string }
  | { format: typeof CARD_FORMAT.multi; options: CardOption[]; correctIds: string[] };

export type StoredAnswer = CardAnswer | GuessAnswer;

// How many template cards to pick, and of which formats.
export interface CardMix {
  cards: number;
  formats: Record<CardAnswer['format'], number>;
}

// slots are pre-formatted for wording: '"Zombie"', '1994', '4:12'.
export interface Finding {
  checkId: CheckId;
  topic: Topic;
  trackNumbers: number[];
  trackIsrcs: string[];
  answer: CardAnswer;
  slots: Record<string, string>;
  difficulty: Difficulty;
  anchorId: string | null;
  anchorWorld: AnchorWorld | null;
  usedFacts: FactKey[];
  // Facts about songs the card is not about, which its reveal still gives away.
  extraFacts?: CardFact[];
  // Earliest release year that makes a swipe's claim true.
  claimFrom?: number;
  // The missing word, so two words shared by the same songs are two cards.
  subject?: string;
}

export type Check = (ctx: CheckContext) => Finding[];

// What this playlist's recent quizzes showed, newest quiz first.
export interface PlayHistory {
  recent: { fingerprints: string[]; anchorIds: string[] }[];
}

export interface Wording {
  prompts: string[];
  explanation: string;
}

export type FormatWording = Partial<Record<CardFormat, Wording>>;

export type WordingTable = Partial<Record<CheckId, FormatWording>>;

// Anchor cards read differently per song measure ("more writers" vs "lasts longer").
export type AnchorWordingTable = Partial<
  Record<MeasureUnit, Partial<Record<Comparison, FormatWording>>>
>;

export interface DidYouKnow {
  text: string;
  sourceUrl: string | null;
  kind: RevealNote;
}

export interface RenderContext {
  tracks: QuizTrack[];
  rng: Rng;
  // Approved anchors: anchor cards use their own record, song cards may fall back to a general fact.
  anchors: Anchor[];
}

export interface StoredCard {
  card: QuizCard;
  answer: StoredAnswer;
  reveal: Omit<Reveal, 'correct' | 'didYouKnow' | 'song'> & {
    didYouKnow: DidYouKnow | null;
    song: SongFacts | null;
  };
  fingerprint: string;
  anchorId: string | null;
  difficulty: Difficulty;
}
