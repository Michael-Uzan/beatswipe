import { TEMPLATES } from '../../config/templates.config';
import { DIFFICULTY, SHIFT_KIND } from '../../consts/templates.consts';
import type { Difficulty, Rng, ShiftKind } from '../../types/templates.types';

// A moved value must land strictly outside this distance from the real one.
export function marginFor(kind: ShiftKind, real: number): number {
  const { margins } = TEMPLATES;
  if (kind === SHIFT_KIND.durationSec) {
    return Math.max(margins.durationSec, Math.ceil(real * margins.durationRatio));
  }

  return margins[kind];
}

function shiftSize(kind: ShiftKind, difficulty: Difficulty, rng: Rng): number {
  if (difficulty === DIFFICULTY.near) {
    const [low, high] = TEMPLATES.falseShift.near[kind];

    return low + rng.int(high - low + 1);
  }
  const base = TEMPLATES.falseShift.obvious[kind];

  return base + rng.int(Math.floor(base / 2) + 1);
}

// Near shifts on long songs may grow past the near range to clear the ratio margin.
export function shiftValue(
  real: number,
  kind: ShiftKind,
  difficulty: Difficulty,
  rng: Rng,
): number {
  const size = Math.max(shiftSize(kind, difficulty, rng), marginFor(kind, real) + 1);
  const goDown = rng.next() < 0.5 && real - size > 0;

  return goDown ? real - size : real + size;
}
