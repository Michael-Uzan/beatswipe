import { describe, expect, it } from 'vitest';

import { createRng } from '../../utils/random.utils';
import { pickClipSeconds, secondsDb } from './loudness.utils';

const RATE = 1000;

function sine(seconds: number): Float32Array {
  return Float32Array.from({ length: seconds * RATE }, (_, i) =>
    Math.sin((2 * Math.PI * 50 * i) / RATE),
  );
}

function levels(length: number, db: number): number[] {
  return Array.from({ length }, () => db);
}

describe('secondsDb', () => {
  it('does not report silence as audible', () => {
    const db = secondsDb({ samples: new Float32Array(2 * RATE), sampleRate: RATE });

    expect(db).toHaveLength(2);
    expect(db.every((level) => level < -80)).toBe(true);
  });

  it('does not use a scale other than dB below full scale 1.0', () => {
    const [level] = secondsDb({ samples: sine(1), sampleRate: RATE });

    expect(Math.abs((level ?? 0) + 3.01)).toBeLessThan(0.1);
  });

  it('does not count a trailing part-second as a second', () => {
    const db = secondsDb({ samples: sine(3).subarray(0, 2.5 * RATE), sampleRate: RATE });

    expect(db).toHaveLength(2);
  });
});

describe('pickClipSeconds', () => {
  it('never picks the fade-in, the fade-out or two neighbouring seconds', () => {
    for (let seed = 0; seed < 100; seed++) {
      const pair = pickClipSeconds(levels(30, -10), createRng(String(seed)));
      const [first, second] = pair ?? [0, 0];

      expect(Math.abs(first - second)).toBeGreaterThanOrEqual(8);
      expect([first, second]).not.toContain(0);
      expect([first, second]).not.toContain(29);
    }
  });

  it('does not let a clip run into the fade-out or a silent second', () => {
    const db = levels(30, -10).map((level, i) => (i % 7 === 0 ? -Infinity : level));

    for (let seed = 0; seed < 100; seed++) {
      const [first, second] = pickClipSeconds(db, createRng(String(seed))) ?? [0, 0];
      const heard = [first, first + 1, second, second + 1, second + 2];

      expect(heard.map((index) => db[index])).toEqual([-10, -10, -10, -10, -10]);
      expect(second + 2).toBeLessThan(29);
    }
  });

  it('does not cut a clip from a song that is too quiet all through', () => {
    expect(pickClipSeconds(levels(30, -50), createRng('quiet'))).toBeNull();
  });

  it('does not pair the only loud second with a silent one', () => {
    const db = levels(30, -Infinity);
    db[10] = -10;

    expect(pickClipSeconds(db, createRng('one'))).toBeNull();
  });

  it('does not pick a stretch far quieter than the rest of the song', () => {
    const db = levels(30, -10).map((level, i) => (i >= 5 && i < 15 ? -30 : level));

    for (let seed = 0; seed < 100; seed++) {
      const pair = pickClipSeconds(db, createRng(String(seed))) ?? [];

      expect(pair).toHaveLength(2);
      expect(pair.map((second) => db[second])).toEqual([-10, -10]);
    }
  });

  it('does not reject a second for being louder than the median', () => {
    const db = levels(30, -20);
    db[3] = -5;
    db[20] = -5;
    const picked = new Set<number>();

    for (let seed = 0; seed < 300; seed++) {
      for (const second of pickClipSeconds(db, createRng(String(seed))) ?? []) {
        picked.add(second);
      }
    }

    expect(picked).toContain(3);
    expect(picked).toContain(20);
  });

  it('does not invent a pair for a preview that is too short', () => {
    expect(pickClipSeconds(levels(9, -10), createRng('short'))).toBeNull();
    expect(pickClipSeconds([], createRng('empty'))).toBeNull();
  });
});
