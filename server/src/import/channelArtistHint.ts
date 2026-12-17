import {
  CAMEL_BOUNDARY_PATTERN,
  CHANNEL_SUFFIX_PATTERNS,
  TOPIC_SUFFIX_PATTERN,
} from '../consts/titleNoise.consts';
import { collapseWhitespace } from '../utils/text.utils';

export function channelArtistHint(channel: string): string {
  let hint = channel.replace(TOPIC_SUFFIX_PATTERN, '');
  for (const pattern of CHANNEL_SUFFIX_PATTERNS) {
    hint = hint.replace(pattern, '');
  }
  // "JohnnyCash" (from JohnnyCashVEVO) → "Johnny Cash"; channels with spaces are left alone.
  const isSquashed = !hint.includes(' ');
  const spaced = isSquashed ? hint.replace(CAMEL_BOUNDARY_PATTERN, '$1 $2') : hint;
  const cleaned = collapseWhitespace(spaced);

  return cleaned || collapseWhitespace(channel);
}
