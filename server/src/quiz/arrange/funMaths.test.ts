import { describe, expect, it } from 'vitest';

import { DYK_KIND, DYK_TIER } from '../../consts/arrange.consts';
import { FACT_KEY } from '../../consts/templates.consts';
import { quizTrack } from '../../templates/checks/checks.fixtures';
import { createRng } from '../../utils/random.utils';
import { funMaths } from './funMaths';

const RNG = createRng('maths');

describe('funMaths', () => {
  it('fun maths touches the lengths it adds up', () => {
    const tracks = [1, 2, 3].map((number) => quizTrack(number, { durationSec: 340 }));
    const [item] = funMaths(tracks, RNG);

    expect(item?.tier).toBe(DYK_TIER.maths);
    expect(item?.kindKey).toBe(DYK_KIND.mathsWalk);
    expect(item?.text).toContain('3 songs');
    expect(item?.text).toContain('17 minutes');
    expect(item?.text).toContain('1.4 km');
    expect(item?.touches).toEqual(
      tracks.map((track) => ({ trackNumber: track.number, key: FACT_KEY.length })),
    );
  });

  it('a single song gets how far sound travels during it', () => {
    const [item] = funMaths([quizTrack(4, { durationSec: 300 })], RNG);

    expect(item?.kindKey).toBe(DYK_KIND.mathsSound);
    expect(item?.text).toContain('102.9 km');
    expect(item?.touches).toEqual([{ trackNumber: 4, key: FACT_KEY.length }]);
  });

  it('the sound fact shows its sum', () => {
    const track = quizTrack(1, { title: 'Angel', durationSec: 235 });
    const first = { ...RNG, pick: <T>(items: readonly T[]): T => items[0] as T };
    const [item] = funMaths([track], first);
    const sum = 'Sound moves 343 m/s, so 343 × 235 ≈ 80.6 km.';

    expect(item?.text).toBe(`"Angel" runs 3:55 (235 s). ${sum}`);
    for (const seed of ['a', 'b', 'c', 'd']) {
      const [other] = funMaths([track], createRng(seed));

      expect(other?.text).toContain('343 × 235 ≈ 80.6 km');
      expect(other?.text).toContain('3:55');
    }
  });

  it('the walk fact shows its sum', () => {
    const tracks = [1, 2, 3].map((number) => quizTrack(number, { durationSec: 200 }));
    const first = { ...RNG, pick: <T>(items: readonly T[]): T => items[0] as T };
    const [item] = funMaths(tracks, first);

    expect(item?.text).toBe(
      "Back to back, these 3 songs run 10 minutes. At 5 km/h that's 5 × 10 ÷ 60 ≈ 0.8 km of walking.",
    );
  });

  it('gives nothing when no length is known', () => {
    expect(funMaths([quizTrack(1, { durationSec: 0 })], RNG)).toEqual([]);
  });
});
