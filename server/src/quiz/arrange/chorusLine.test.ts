import { describe, expect, it } from 'vitest';

import { DYK_TIER } from '../../consts/arrange.consts';
import { FACT_KEY } from '../../consts/templates.consts';
import { quizTrack } from '../../templates/checks/checks.fixtures';
import { createRng } from '../../utils/random.utils';
import { chorusLines } from './chorusLine';

const RNG = createRng('chorus');

describe('chorusLines', () => {
  it('a chorus line is labelled with its song', () => {
    const track = quizTrack(3, {
      title: 'Caught Somewhere in Time',
      chorus: ['Line one', 'Line two'],
    });
    const [item] = chorusLines([track], RNG);

    expect(item?.tier).toBe(DYK_TIER.chorus);
    expect(item?.text).toContain('"Caught Somewhere in Time"');
    expect(item?.text).toContain('Line one / Line two');
    expect(item?.touches).toEqual([{ trackNumber: 3, key: FACT_KEY.chorus }]);
  });

  it('skips songs without a stored chorus', () => {
    expect(chorusLines([quizTrack(1), quizTrack(2, { chorus: [] })], RNG)).toEqual([]);
  });
});
