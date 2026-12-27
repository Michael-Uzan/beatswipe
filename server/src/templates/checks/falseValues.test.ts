import { describe, expect, it } from 'vitest';

import { TEMPLATES } from '../../config/templates.config';
import { DIFFICULTY, SHIFT_KIND } from '../../consts/templates.consts';
import { createRng } from '../../utils/random.utils';
import { marginFor, shiftValue } from './falseValues';

const KINDS = Object.values(SHIFT_KIND);
const DIFFICULTIES = Object.values(DIFFICULTY);

describe('shiftValue', () => {
  it('shiftValue never returns a value inside the margin', () => {
    const reals = { years: [1965, 2024], bpm: [62, 128, 198], durationSec: [45, 200, 480] };
    for (const kind of KINDS) {
      for (const difficulty of DIFFICULTIES) {
        for (const real of reals[kind]) {
          for (let i = 0; i < 50; i++) {
            const shifted = shiftValue(real, kind, difficulty, createRng(`s${i}`));

            expect(Math.abs(shifted - real)).toBeGreaterThan(marginFor(kind, real));
          }
        }
      }
    }
  });

  it('a near shift stays near and an obvious shift is big', () => {
    for (let i = 0; i < 50; i++) {
      const near = Math.abs(
        shiftValue(2000, SHIFT_KIND.years, DIFFICULTY.near, createRng(`n${i}`)) - 2000,
      );
      const obvious = Math.abs(
        shiftValue(2000, SHIFT_KIND.years, DIFFICULTY.obvious, createRng(`o${i}`)) - 2000,
      );

      expect(near).toBeGreaterThanOrEqual(TEMPLATES.falseShift.near.years[0]);
      expect(near).toBeLessThanOrEqual(TEMPLATES.falseShift.near.years[1]);
      expect(obvious).toBeGreaterThanOrEqual(TEMPLATES.falseShift.obvious.years);
    }
  });

  it('a short song is never shifted to zero or below', () => {
    for (let i = 0; i < 50; i++) {
      const shifted = shiftValue(
        40,
        SHIFT_KIND.durationSec,
        DIFFICULTY.obvious,
        createRng(`d${i}`),
      );

      expect(shifted).toBeGreaterThan(0);
    }
  });

  it('long songs get a ratio margin larger than the fixed one', () => {
    expect(marginFor(SHIFT_KIND.durationSec, 400)).toBe(40);
    expect(marginFor(SHIFT_KIND.durationSec, 60)).toBe(TEMPLATES.margins.durationSec);
  });
});
