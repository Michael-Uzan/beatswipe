import { KEY_MODE } from '../consts/enrich.consts';
import type { MusicalKey } from '../types/enrich.types';

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NATURAL_SEMITONE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const KEY_PATTERN = /^([A-G])([#♯b♭]?)\s*(m|min|minor|maj|major)?$/i;
const MINOR_WORDS = ['m', 'min', 'minor'];

// One spelling per key (sharps only), so "Bb" and "A#" count as the same key in cards.
export function parseMusicalKey(raw: string | null): MusicalKey | null {
  const match = KEY_PATTERN.exec(raw?.trim() ?? '');
  const letter = match?.[1]?.toUpperCase();
  if (!match || !letter) {
    return null;
  }
  const accidental = match[2] ?? '';
  const shift = /[#♯]/.test(accidental) ? 1 : accidental ? -1 : 0;
  const semitone = ((NATURAL_SEMITONE[letter] ?? 0) + shift + 12) % 12;
  const modeWord = match[3]?.toLowerCase() ?? '';
  const key = {
    tonic: SHARP_NAMES[semitone] ?? letter,
    mode: MINOR_WORDS.includes(modeWord) ? KEY_MODE.minor : KEY_MODE.major,
  };

  return key;
}
