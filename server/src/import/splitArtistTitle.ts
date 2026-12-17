import { PARSE_RULE } from '@beatswipe/shared';

import {
  PIPE_SEPARATOR,
  QUOTED_TITLE_PATTERN,
  LEADING_QUOTED_PATTERN,
  TITLE_SEPARATORS,
} from '../consts/titleNoise.consts';
import type { SplitResult } from '../types/parsedTitle.types';
import { normalizeForCompare } from '../utils/text.utils';
import { stripFeaturing } from './stripTitleNoise';

// Dashes win; a pipe only separates artist and title when the title has no dash.
function findFirstSeparator(text: string): { index: number; length: number } | null {
  const separators = TITLE_SEPARATORS.some((separator) => text.includes(separator))
    ? TITLE_SEPARATORS
    : [PIPE_SEPARATOR];
  const hits = separators
    .map((separator) => ({
      index: text.indexOf(separator),
      length: separator.length,
    }))
    .filter((hit) => hit.index > 0);
  hits.sort((a, b) => a.index - b.index);

  return hits[0] ?? null;
}

function cleanTitleSide(text: string): string {
  const quoted = LEADING_QUOTED_PATTERN.exec(text)?.[1];

  return stripFeaturing(quoted ?? text);
}

function splitOnSeparator(text: string, channelHint: string): SplitResult | null {
  const separator = findFirstSeparator(text);
  if (!separator) {
    return null;
  }
  const left = text.slice(0, separator.index);
  const [right = ''] = text.slice(separator.index + separator.length).split(PIPE_SEPARATOR);
  const hint = normalizeForCompare(channelHint);
  // "Title - Artist" uploads: the right side names the channel's artist and the left doesn't.
  const rightIsArtist = normalizeForCompare(stripFeaturing(right)) === hint;
  const leftIsArtist = normalizeForCompare(stripFeaturing(left)) === hint;
  const isReversed = rightIsArtist && !leftIsArtist;
  const artist = stripFeaturing(isReversed ? right : left);
  const title = cleanTitleSide(isReversed ? left : right);

  return { artist, title, rule: PARSE_RULE.separator };
}

function splitOnQuotes(text: string, channelHint: string): SplitResult | null {
  const match = QUOTED_TITLE_PATTERN.exec(text);
  if (!match) {
    return null;
  }
  const [, before = '', quoted = ''] = match;
  const artistBefore = stripFeaturing(before);
  const artist = artistBefore || channelHint;

  return { artist, title: quoted.trim(), rule: PARSE_RULE.quoted };
}

export function splitArtistTitle(cleaned: string, channelHint: string): SplitResult | null {
  return splitOnSeparator(cleaned, channelHint) ?? splitOnQuotes(cleaned, channelHint);
}
