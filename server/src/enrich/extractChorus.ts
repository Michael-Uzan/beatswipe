import { ENRICH } from '../config/enrich.config';
import { normalizeForCompare } from '../utils/text.utils';

const MIN_CHORUS_LINES = 2;

function stanzasOf(lyrics: string): string[][] {
  const blocks = lyrics.split(/\n\s*\n/);

  return blocks.map((block) =>
    block
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
  );
}

function keyOf(lines: string[]): string {
  return lines.map(normalizeForCompare).join('\n');
}

// The chorus is the stanza sung most often (ties: the earliest).
function repeatedStanza(stanzas: string[][]): string[] | null {
  const counts = new Map<string, { lines: string[]; count: number }>();
  for (const lines of stanzas.filter((stanza) => stanza.length >= MIN_CHORUS_LINES)) {
    const entry = counts.get(keyOf(lines)) ?? { lines, count: 0 };
    entry.count += 1;
    counts.set(keyOf(lines), entry);
  }
  let best: { lines: string[]; count: number } | null = null;
  for (const entry of counts.values()) {
    if (entry.count >= 2 && (!best || entry.count > best.count)) {
      best = entry;
    }
  }

  return best?.lines ?? null;
}

// Fallback when stanzas differ: the longest run of lines that appears at least twice.
function repeatedRun(lines: string[]): string[] | null {
  const keys = lines.map(normalizeForCompare);
  for (let size = Math.floor(lines.length / 2); size >= MIN_CHORUS_LINES; size--) {
    const firstSeen = new Map<string, number>();
    for (let i = 0; i + size <= lines.length; i++) {
      const key = keys.slice(i, i + size).join('\n');
      const first = firstSeen.get(key);
      if (first !== undefined && i >= first + size) {
        return lines.slice(first, first + size);
      }
      if (first === undefined) {
        firstSeen.set(key, i);
      }
    }
  }

  return null;
}

export function extractChorus(lyrics: string): string | null {
  const stanzas = stanzasOf(lyrics);
  const chorus = repeatedStanza(stanzas) ?? repeatedRun(stanzas.flat());

  return chorus ? chorus.join('\n') : null;
}

// Only this short quote is ever stored in Mongo (data-privacy rule: ≤ 25 words).
export function toChorusQuote(chorus: string | null): string | null {
  if (!chorus) {
    return null;
  }
  const parts: string[] = [];
  let left: number = ENRICH.maxChorusQuoteWords;
  for (const line of chorus.split('\n')) {
    const words = line.split(/\s+/).filter(Boolean).slice(0, left);
    if (words.length === 0) {
      break;
    }
    parts.push(words.join(' '));
    left -= words.length;
  }

  return parts.join(' / ');
}
