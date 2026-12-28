import type { FactKey } from '../types/templates.types';

import { FACT_KEY } from './templates.consts';

// A Wikipedia sentence that would give away what the card just asked about.
export const FACT_SPOILERS: Partial<Record<FactKey, RegExp>> = {
  [FACT_KEY.year]: /\b(1[89]|20)\d{2}\b/,
  [FACT_KEY.writers]: /\b(wrote|written|writers?|co-wrote|songwriters?)\b/i,
  [FACT_KEY.basedOn]: /\b(cover|original|sampl\w*|based on|interpolat\w*)\b/i,
  [FACT_KEY.tempo]: /\b(BPM|tempo|beats per minute)\b/i,
  [FACT_KEY.key]: /\b(key of|major|minor)\b/i,
  [FACT_KEY.album]: /\balbum\b/i,
  [FACT_KEY.length]: /\b(minutes?|seconds?|long|longest|shortest|length|duration|lasts?)\b/i,
  [FACT_KEY.chorus]: /\b(chorus|lyrics?|refrain|hook)\b/i,
  [FACT_KEY.rank]: /\b(popular|streams?|streamed|most-played|most played|charts?|charted)\b/i,
};

export const WIKI_FACT = {
  minChars: 20,
  maxChars: 220,
  maxFacts: 5,
} as const;

// What makes a sentence worth telling: records, firsts, charts, awards, big numbers.
export const WIKI_HOOKS: readonly RegExp[] = [
  /\bfirst\b/i,
  /\bonly\b/i,
  // Lower-case only: "Interscope Records" is a label, not a record.
  /\brecords?\b/,
  /\bNo\. ?1\b|\bnumber one\b|\btopped\b/i,
  /\b(million|billion)\b/i,
  /\b(award|Grammy|Brit|MTV|Hall of Fame|Guinness)\b/i,
  /\b(best-selling|most|longest|biggest|highest)\b/i,
  /\b(inspired|banned|famous|named after|originally)\b/i,
];

// Dots that don't end a sentence ("No. 1", "Dr. Dre", "U.S.", "R. Kelly").
export const NOT_SENTENCE_END = /\b(No|Dr|Mr|Mrs|Ms|St|Jr|Sr|vs|Vol|feat|ft|U\.S|U\.K|Mt|[A-Z])\.$/;

// Sentences that only make sense after one we don't show.
export const LEANS_ON_CONTEXT =
  /\balso\b|^(However|This|These|Then|Meanwhile|Instead|Despite this)\b/;

// A library did-you-know may show without its fact, so it can't open on a dangling pronoun.
export const NO_SUBJECT_START = /^(It|Its|Those|These|This|They|Despite its)\b/;
