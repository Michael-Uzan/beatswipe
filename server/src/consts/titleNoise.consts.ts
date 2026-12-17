// A ()/[] group is noise when it holds one of these words; other brackets are part of the title.
// "clean" only when it closes the group: "(Clean)" yes, "(Clean Bandit Remix)" no.
export const NOISE_KEYWORD_PATTERN =
  /\b(official|video|audio|lyrics?|visuali[sz]er|hd|hq|4k|remaster(ed)?|explicit|live|unplugged|feat|ft|featuring|m\/v|dir|prod|directed|produced|starring|version|clip)\b|\bclean(\s+version)?\s*[)\]]/i;

// "(Taylor's Version)" is a separate recording, not a tag: it stays.
export const KEPT_VERSION_PATTERN = /['’]s version/i;

export const BRACKET_GROUP_PATTERN = /\s*[([][^()[\]]*[)\]]/g;

// "Song - Remastered 2009", "Song - 2011 Remaster", "Song - Live at Knebworth" — not "Oasis - Live Forever".
export const DASH_SUFFIX_PATTERN =
  /\s[-–—]\s((\d{4}\s)?remaster(ed)?\b|live(\s(at|from|in|on)\b|$)).*$/i;

// " | " splits segments: noise ones ("| Official Video") are dropped, otherwise it can be the separator.
export const PIPE_SEPARATOR = ' | ';

// Decorations like ♪ ★ ❤ around titles.
export const SYMBOL_PATTERN = /\p{So}/gu;

// A title side that opens with a quote: "'DRIP' M/V", "“Gabriela” Performance Video". Not "Sweet Child O' Mine".
export const LEADING_QUOTED_PATTERN = /^["“'‘](.+?)["”'’](?=\s|$)/;

// "(with Joe Jonas)" is a credit; "(A Deal With God)" is part of the title.
export const WITH_CREDIT_PATTERN = /^\s*[([]\s*with\s/i;

// A letter after # : "#1 Crush" is a title, "#PaintTheTownRed" is a tag.
export const HASHTAG_PATTERN = /(^|\s)#\p{L}\S*/gu;

// "Stateside + Zara Larsson": lyric channels use + for a featured artist.
export const FEATURING_PATTERN = /\s(feat\.?|ft\.?|featuring)\s.*$|\s\+\s[^()[\]]*$/i;

export const TITLE_SEPARATORS = [' - ', ' – ', ' — '] as const;

export const QUOTED_TITLE_PATTERN = /^(.*?)\s*["“](.+?)["”]/;

export const TOPIC_SUFFIX_PATTERN = /\s-\sTopic$/;

export const CHANNEL_SUFFIX_PATTERNS = [/VEVO$/i, /\s?Official$/i] as const;

export const CAMEL_BOUNDARY_PATTERN = /([a-z])([A-Z])/g;

export const PROVIDED_TO_MARKER = 'Provided to YouTube by';

export const PROVIDED_TO_FIELD_SEPARATOR = ' · ';

export const RELEASED_ON_PATTERN = /Released on:\s*(\d{4})-\d{2}-\d{2}/;
