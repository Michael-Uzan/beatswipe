import { TOPIC } from '@beatswipe/shared';
import type { Topic } from '@beatswipe/shared';

import { CHECK_ID } from '../../consts/templates.consts';
import type { SourcedFact } from '../../types/arrange.types';
import type { CheckId } from '../../types/templates.types';

// A fixed fact for a check whose own reveal stays short.
export const CHECK_DID_YOU_KNOW: Partial<Record<CheckId, SourcedFact>> = {
  [CHECK_ID.tuningNote]: {
    text: 'Orchestras tune to A (440 Hz) so every instrument plays in tune together.',
    sourceUrl: 'https://en.wikipedia.org/wiki/A440_(pitch_standard)',
  },
};

// Distance facts have one phrasing each.
export const DISTANCE_WORDING = {
  trip: '{trip}: {km} km at {speed} km/h. That takes almost exactly as long as {music}.',
  sound:
    'While {label} plays ({time}), sound travels {km} km: almost exactly {distance}. Why: {seconds} seconds × {speed} m/s.',
  music: {
    song: '{label}: {time}',
    card: 'these {count} songs back to back: {time}',
    playlist: 'the {count} songs we know in this playlist: {time}',
  },
} as const;

// 2–4 phrasings per kind; the rng only picks among them.
export const ARRANGE_WORDING = {
  basedOn: [
    '{label} is based on an older song, {original}.',
    '{label} borrows from an older song, {original}.',
    'The roots of {label} go back to an older song, {original}.',
  ],
  sameYear: [
    '{a} and {b} both came out in {year}.',
    '{a} and {b} are the same age: both from {year}.',
  ],
  sameAlbum: [
    '{a} and {b} share an album, "{album}".',
    '{a} and {b} come from the same album, "{album}".',
  ],
  sameKey: ['{a} and {b} are in the same key.', '{a} and {b} share a key.'],
  sameArtist: ['{a} and {b} are both by {artist}.', '{artist} is behind both {a} and {b}.'],
  chorus: ['From {label}: "{lines}"', 'The chorus of {label} goes: "{lines}"'],
  clueBlankTitle: [
    "Hold on to this: that chorus of {label} keeps coming back to the song's own title.",
    "Remember: the chorus of {label} circles back to the song's own title.",
  ],
  clueBlankLetter: [
    "Remember: in the chorus of {label}, the missing word starts with '{letter}'.",
    "Hold on to this: the word missing from the chorus of {label} begins with '{letter}'.",
  ],
  clueBlankFirstHalf: [
    'Remember: the word missing from the chorus of {label} starts in the first half of the alphabet.',
    'Hold on to this: the missing word in the chorus of {label} begins with a letter from A to M.',
  ],
  clueBlankSecondHalf: [
    'Remember: the word missing from the chorus of {label} starts in the second half of the alphabet.',
    'Hold on to this: the missing word in the chorus of {label} begins with a letter from N to Z.',
  ],
  clueKey: [
    'Remember: {label} is written in the {mode} mode.',
    'Hold on to this: {label} lives in the {mode} mode.',
    'Remember: {label} sticks to the {mode} mode.',
  ],
  clueSharedKey: [
    'Remember: two songs in this playlist share a {mode} key.',
    'Hold on to this: a pair of songs here are in the same {mode} key.',
    'Remember: somewhere in this playlist, two songs sit in the same {mode} key.',
  ],
  clueTitleYear: [
    "Remember: {label} isn't from {year}, whatever the title says.",
    'Hold on to this: despite the title, {label} was not released in {year}.',
  ],
  clueRemaster: ['The version of {label} here is a {year} remaster. The song itself is older.'],
  clueSameDecade: [
    'Remember: {label} came out the same decade as {other}.',
    'Hold on to this: {label} and {other} are from the same decade.',
  ],
  clueSibling: [
    'Remember: {label} has a sibling in this playlist.',
    'Hold on to this: {label} has a sibling somewhere in this playlist.',
  ],
  // Names the topic of a later card, never a fact or a song.
  teasers: {
    [TOPIC.musicTheory]: [
      'Coming up: a question about the music itself. Keep your ears open.',
      'Coming up: a question about how these songs are built. Listen closely.',
      'Coming up: a music theory question. Think about how these songs sound.',
    ],
    [TOPIC.lyrics]: [
      'Coming up: a question about lyrics. Pay attention to the words.',
      'Coming up: a question about what gets sung. Listen to the words.',
      'Coming up: a lyrics question. Words matter here.',
    ],
    [TOPIC.releaseHistory]: [
      'Coming up: a question about release dates. Think about when these songs came out.',
      'Coming up: a question about when songs were released. Keep the eras in mind.',
    ],
    [TOPIC.artistsCredits]: [
      'Coming up: a question about the people behind the songs. Think about who made them.',
      'Coming up: a question about artists and credits. Know who is behind each track.',
    ],
    [TOPIC.coversSamples]: [
      'Coming up: a question about covers and samples. Some songs have older roots.',
      'Coming up: a question about where songs come from. Not every track is original.',
    ],
    [TOPIC.stories]: [
      'Coming up: a question about the stories around the music. Some songs come with a tale.',
      'Coming up: a question about the world behind these songs. Think beyond the music.',
    ],
    [TOPIC.songStats]: [
      'Coming up: a question about song stats. Think about how these songs measure up.',
      'Coming up: a question about the numbers behind the songs. Compare them.',
    ],
  } satisfies Record<Topic, readonly string[]>,
} as const;
