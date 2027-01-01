import { describe, expect, it } from 'vitest';

import { createRng } from '../../utils/random.utils';
import { cutClips } from './cutClips';

const RATE = 1000;

// Each second has its own level, so a clip cut from the wrong place shows.
function rising(seconds: number): Float32Array {
  return Float32Array.from({ length: seconds * RATE }, (_, i) => 0.5 + Math.floor(i / RATE) / 100);
}

function middleSample(wav: Uint8Array): number {
  return new DataView(wav.buffer, wav.byteOffset).getInt16(44 + RATE, true);
}

describe('cutClips', () => {
  it('does not cut audio from a second other than the one it reports', () => {
    const clips = cutClips({ samples: rising(30), sampleRate: RATE }, createRng('cut')) ?? [];

    expect(clips).toHaveLength(2);
    for (const clip of clips) {
      expect(middleSample(clip.wav)).toBeCloseTo((0.5 + clip.startSec / 100) * 32_767, -1);
    }
  });

  it('does not swap the clip lengths: the last try gets the longer one', () => {
    const clips = cutClips({ samples: rising(30), sampleRate: RATE }, createRng('cut')) ?? [];
    const seconds = clips.map(({ wav }) => (wav.length - 44) / 2 / RATE);

    expect(seconds).toEqual([1.7, 2.3]);
  });

  it('does not hand out silent clips', () => {
    const silence = { samples: new Float32Array(30 * RATE), sampleRate: RATE };

    expect(cutClips(silence, createRng('silent'))).toBeNull();
  });
});
