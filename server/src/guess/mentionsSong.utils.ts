import { QUOTED_SEGMENT_PATTERN } from '../consts/guess.consts';
import { normalizeForCompare } from '../utils/text.utils';

// A one word title only counts in quotes: "an angel sings" is not about the song "Angel".
export function mentionsSong(text: string, title: string): boolean {
  const wanted = normalizeForCompare(title);
  if (wanted === '') {
    return false;
  }
  const quoted = [...text.matchAll(QUOTED_SEGMENT_PATTERN)];
  if (quoted.some((match) => normalizeForCompare(match[1] ?? match[2] ?? '') === wanted)) {
    return true;
  }

  return wanted.includes(' ') && ` ${normalizeForCompare(text)} `.includes(` ${wanted} `);
}
