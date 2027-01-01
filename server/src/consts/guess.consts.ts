export const GUESS_CARD = {
  checkId: 'guessSong',
  prompt: 'Which song is this?',
  placeholderId: 'guess',
} as const;

export const CLIP_HEADERS = {
  'content-type': 'audio/wav',
  'cache-control': 'no-store',
} as const;

export const GUESS_TEXT = {
  explanation: 'This was "{title}" by {artist}.',
  covers: 'MusicBrainz lists {count} covers of it.',
  views: 'The video in your playlist has {amount} YouTube views.',
  million: '{count} million',
  billion: '{count} billion',
} as const;

export const VIEW_UNIT = { million: 1_000_000, billion: 1_000_000_000 } as const;

// Strongest first: chart peak, award, sales or streams, radio.
export const IMPACT_PATTERNS: readonly RegExp[] = [
  /\b(charts?|charted|charting|Hot 100|top[ -](ten|10)|number[ -]one|No\. ?1|peaked|peaking)\b/i,
  // "won't" is not a win.
  /\b(Grammys?|awards?|won(?!['’]t))\b/i,
  /\b(certified|gold certification|platinum|sold|sales|billion|streamed|streams?(?! of consciousness))\b/i,
  // Being sent to radio is a release, not a success.
  /^(?!.*\b(released|serviced|sent|issued)\b.{0,20}?\bto\b.{0,60}?\bradio\b).*\b(radio|airplay)\b/i,
];

// Another recording's success, or no success at all.
export const IMPACT_SKIP_PATTERN =
  /\b(versions?|covers?|covered|recording of|renditions?|failed to|did not|was not)\b/i;

export const LETTER_OR_DIGIT_PATTERN = /[\p{L}\p{N}]/gu;

export const NON_LATIN_LETTER_PATTERN = /(?!\p{Script=Latin})\p{L}/u;

// The lookbehind keeps a bracket that starts the title, quoted or not.
export const LATER_BRACKET_PATTERN = /(?<!^["“]?)\s*[([][^()[\]]*[)\]]/g;

export const QUOTED_SEGMENT_PATTERN = /“([^“”]*)”|"([^"]*)"/g;

export const DEEZER_ALBUM_TYPE = { album: 'album' } as const;
