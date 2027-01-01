import { readFile } from 'node:fs/promises';

import { describe, expect, it } from 'vitest';

import { decodeMp3, toMono } from './decodeMp3';
import { secondsDb } from './loudness.utils';

describe('decodeMp3', () => {
  it('does not get the sample rate or length of a preview wrong', async () => {
    const bytes = await readFile(new URL('./tone.fixture.mp3', import.meta.url));

    const audio = await decodeMp3(bytes);

    expect(audio.sampleRate).toBe(44_100);
    expect(Math.abs(audio.samples.length / audio.sampleRate - 3)).toBeLessThan(0.1);
    expect(secondsDb(audio)[1]).toBeGreaterThan(-35);
  });

  it('does not turn bytes that are not audio into sound', async () => {
    const audio = await decodeMp3(new TextEncoder().encode('<html>not found</html>'));

    expect(audio.samples).toHaveLength(0);
  });
});

describe('toMono', () => {
  it('does not drop a channel of a stereo preview', () => {
    const mono = toMono([new Float32Array([1, 0.5]), new Float32Array([0, -0.5])]);

    expect(mono).toEqual(new Float32Array([0.5, 0]));
  });
});
