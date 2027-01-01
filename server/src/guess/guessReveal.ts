import type { Reveal } from '@beatswipe/shared';

import type { GuessTry } from '../types/quiz.types';
import type { StoredCard } from '../types/templates.types';

// The reveal of a finished guess card, for the last try and for the summary.
export function guessReveal(stored: StoredCard, tries: GuessTry[]): Reveal {
  const solvedAt = tries.findIndex((entry) => entry.correct);
  const solvedOnTry = solvedAt === -1 ? null : solvedAt + 1;
  const correct = solvedOnTry !== null;
  const song = stored.reveal.song ? { ...stored.reveal.song, solvedOnTry } : null;
  const reveal: Reveal = { ...stored.reveal, correct, song };

  return reveal;
}
