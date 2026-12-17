import { PARSE_RULE } from '@beatswipe/shared';

import type { ParsedTitle, SplitResult, TitleSource } from '../types/parsedTitle.types';
import { collapseWhitespace, toPlainText } from '../utils/text.utils';
import { channelArtistHint } from './channelArtistHint';
import { parseProvidedToYoutube, readReleaseYear } from './parseProvidedToYoutube';
import { parseTopicChannel } from './parseTopicChannel';
import { splitArtistTitle } from './splitArtistTitle';
import { stripFeaturing, stripTitleNoise } from './stripTitleNoise';

// "Provided to YouTube by" goes first, ahead of spec §6.1's order: the release line credits the real
// artist, while the Topic channel can be generic ("Release - Topic") or respelled ("Smasher" for sma$her).
function matchRule(video: TitleSource): SplitResult {
  const providedTo = parseProvidedToYoutube(video.description);
  if (providedTo) {
    return { ...providedTo, rule: PARSE_RULE.providedTo };
  }
  const topic = parseTopicChannel(video.title, video.channelTitle);
  if (topic) {
    return { ...topic, rule: PARSE_RULE.topic };
  }
  const hint = channelArtistHint(video.channelTitle);
  const cleaned = stripTitleNoise(video.title);
  const split = splitArtistTitle(cleaned, hint);
  if (split) {
    return split;
  }

  return { artist: hint, title: cleaned, rule: PARSE_RULE.channelHint };
}

function finalTitle(title: string, rawTitle: string): string {
  const cleaned = stripFeaturing(stripTitleNoise(title));

  return cleaned || collapseWhitespace(rawTitle);
}

export function parseVideoTitle(video: TitleSource): ParsedTitle {
  const match = matchRule(video);
  const title = finalTitle(match.title, video.title);
  const artist = toPlainText(match.artist);
  const releaseYear = readReleaseYear(video.description);

  return { artist, title, releaseYear, rule: match.rule };
}
