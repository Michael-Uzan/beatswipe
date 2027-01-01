import { describe, expect, it } from 'vitest';

import { toWav } from './wav.utils';

const RATE = 44_100;
const HEADER_BYTES = 44;

function sampleAt(wav: Uint8Array, index: number): number {
  return new DataView(wav.buffer, wav.byteOffset).getInt16(HEADER_BYTES + index * 2, true);
}

describe('toWav', () => {
  it('does not write a file whose size or header players reject', () => {
    const wav = toWav(new Float32Array(RATE).fill(0.5), RATE);
    const view = new DataView(wav.buffer, wav.byteOffset);
    const tag = (start: number) => String.fromCharCode(...wav.subarray(start, start + 4));

    expect(wav).toHaveLength(88_244);
    expect([tag(0), tag(8), tag(12), tag(36)]).toEqual(['RIFF', 'WAVE', 'fmt ', 'data']);
    expect(view.getUint32(4, true)).toBe(88_236);
    expect(view.getUint16(20, true)).toBe(1);
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(24, true)).toBe(RATE);
    expect(view.getUint32(28, true)).toBe(RATE * 2);
    expect(view.getUint16(34, true)).toBe(16);
    expect(view.getUint32(40, true)).toBe(88_200);
  });

  it('does not click at the start or end of the clip', () => {
    const wav = toWav(new Float32Array(RATE).fill(0.5), RATE);

    expect(sampleAt(wav, 0)).toBe(0);
    expect(sampleAt(wav, RATE - 1)).toBe(0);
    expect(sampleAt(wav, 220)).toBeGreaterThan(0);
    expect(sampleAt(wav, 220)).toBeLessThan(sampleAt(wav, RATE / 2));
  });

  it('does not wrap around when a sample is louder than full scale', () => {
    const samples = new Float32Array(RATE).fill(1.5);
    samples[RATE / 2] = -1.5;
    const wav = toWav(samples, RATE);

    expect(sampleAt(wav, 1000)).toBe(32_767);
    expect(sampleAt(wav, RATE / 2)).toBe(-32_767);
  });
});
