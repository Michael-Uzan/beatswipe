import { GUESS } from '../config/guess.config';

// Which clip the player hears on this try (1-based).
export function clipForTry(tryNumber: number): 1 | 2 {
  return tryNumber >= GUESS.secondClipFromTry ? 2 : 1;
}
