import { ANCHOR_WORLD, TOPIC } from '@beatswipe/shared';

import { FACT_KEY } from './templates.consts';

// Used only if the library has no approved fact left: a card always gets a music fact.
export const FALLBACK_DID_YOU_KNOW = {
  text: 'Orchestras tune to the note A, set at 440 Hz by an international standard (ISO 16).',
  sourceUrl: 'https://www.iso.org/standard/3601.html',
} as const;

// Library facts that sit closest to each card topic; any other unseen fact comes after.
export const TOPIC_WORLDS: Record<string, readonly string[]> = {
  [TOPIC.musicTheory]: [ANCHOR_WORLD.theory, ANCHOR_WORLD.science],
  [TOPIC.lyrics]: [ANCHOR_WORLD.theory, ANCHOR_WORLD.legends],
  [TOPIC.releaseHistory]: [ANCHOR_WORLD.legends, ANCHOR_WORLD.ancient],
  [TOPIC.artistsCredits]: [ANCHOR_WORLD.legends, ANCHOR_WORLD.instruments],
  [TOPIC.coversSamples]: [ANCHOR_WORLD.legends, ANCHOR_WORLD.theory],
  [TOPIC.stories]: [ANCHOR_WORLD.legends],
  [TOPIC.songStats]: [ANCHOR_WORLD.science, ANCHOR_WORLD.screenSport],
};

// A Wikipedia sentence that would give away what the card just asked about.
export const FACT_SPOILERS: Record<string, RegExp> = {
  [FACT_KEY.year]: /\b(1[89]|20)\d{2}\b/,
  [FACT_KEY.writers]: /\b(wrote|written|writers?|co-wrote|songwriters?)\b/i,
  [FACT_KEY.basedOn]: /\b(cover|original|sampl\w*|based on|interpolat\w*)\b/i,
  [FACT_KEY.tempo]: /\b(BPM|tempo|key of|major|minor)\b/i,
  [FACT_KEY.album]: /\balbum\b/i,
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
