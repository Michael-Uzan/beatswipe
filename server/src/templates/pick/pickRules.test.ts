import { CARD_FORMAT, TOPIC } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { exactQuiz, pickFinding } from './pick.fixtures';
import { fitsRules, RELAX_LEVELS } from './pickRules';

const STRICT = RELAX_LEVELS[0];
const LOOSEST = RELAX_LEVELS[RELAX_LEVELS.length - 1];

describe('fitsRules', () => {
  it('a check gives one card, even with every rule relaxed', () => {
    const first = pickFinding(0);
    const sameCheck = { ...pickFinding(1), checkId: first.checkId };

    expect(fitsRules([first], sameCheck, LOOSEST)).toBe(false);
  });

  it('an anchor is used once per quiz', () => {
    const first = { ...pickFinding(0), anchorId: 'bolt-100m' };
    const again = { ...pickFinding(1), anchorId: 'bolt-100m' };
    const other = { ...pickFinding(2), anchorId: 'stairway' };

    expect(fitsRules([first], again, LOOSEST)).toBe(false);
    expect(fitsRules([first], other, LOOSEST)).toBe(true);
  });

  it('nothing fits a full quiz', () => {
    expect(fitsRules(exactQuiz(), pickFinding(30), LOOSEST)).toBe(false);
  });

  it('swipes stay within one of half true', () => {
    const threeTrue = [0, 1, 2].map((index) => pickFinding(index, { truth: true }));

    expect(fitsRules(threeTrue, pickFinding(3, { truth: true }), STRICT)).toBe(false);
    expect(fitsRules(threeTrue, pickFinding(3, { truth: false }), STRICT)).toBe(true);
  });

  it('at most 3 near misses while the card mix holds', () => {
    const near = [0, 1, 2].map((index) =>
      pickFinding(index, { format: CARD_FORMAT.single, near: true }),
    );
    const fourth = pickFinding(3, { format: CARD_FORMAT.multi, near: true });

    expect(fitsRules(near, fourth, STRICT)).toBe(false);
    expect(fitsRules(near, fourth, RELAX_LEVELS[2])).toBe(true);
  });

  it('at most 3 cards per topic until topic spread relaxes', () => {
    const lyrics = [0, 1, 2].map((index) => pickFinding(index, { topic: TOPIC.lyrics }));
    const fourth = pickFinding(3, { format: CARD_FORMAT.single, topic: TOPIC.lyrics });

    expect(fitsRules(lyrics, fourth, STRICT)).toBe(false);
    expect(fitsRules(lyrics, fourth, RELAX_LEVELS[1])).toBe(true);
  });

  it('a track is in at most 3 cards until the track cap relaxes', () => {
    const formats = [CARD_FORMAT.swipe, CARD_FORMAT.single, CARD_FORMAT.multi];
    const onTrackOne = formats.map((format, index) => pickFinding(index, { format, tracks: [1] }));
    const fourth = pickFinding(3, { format: CARD_FORMAT.single, tracks: [1, 2] });

    expect(fitsRules(onTrackOne, fourth, RELAX_LEVELS[2])).toBe(false);
    expect(fitsRules(onTrackOne, fourth, LOOSEST)).toBe(true);
  });
});
