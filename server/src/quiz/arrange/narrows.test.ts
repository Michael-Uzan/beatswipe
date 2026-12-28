import { CARD_FORMAT } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { CHECK_ID } from '../../consts/templates.consts';
import { DYK_TIER } from '../../consts/arrange.consts';
import type { Clue } from '../../types/arrange.types';
import { quizTrack } from '../../templates/checks/checks.fixtures';
import { swipeAnswer } from '../../templates/checks/checks.utils';
import { findingOf, singleOf } from './clues.fixtures';
import { narrows } from './narrows';

const SONG = quizTrack(1);
const LABELS = ['one', 'two', 'three', 'four'];

function clueRuling(rulesOut: string[]): Clue {
  return { text: 'x', sourceUrl: null, tier: DYK_TIER.clue, touches: [], rulesOut, seenKey: 'x' };
}

describe('narrows', () => {
  const payoff = findingOf(CHECK_ID.fillBlank, [SONG], singleOf(LABELS, 'one'));

  it('accepts a clue that rules out wrong options and leaves two standing', () => {
    expect(narrows(clueRuling(['c']), payoff)).toBe(true);
    expect(narrows(clueRuling(['c', 'd']), payoff)).toBe(true);
  });

  it('a clue that leaves one option standing is rejected', () => {
    expect(narrows(clueRuling(['b', 'c', 'd']), payoff)).toBe(false);
  });

  it('a clue that rules out the right answer is rejected', () => {
    expect(narrows(clueRuling(['a']), payoff)).toBe(false);
  });

  it('a clue that rules out nothing is rejected', () => {
    expect(narrows(clueRuling([]), payoff)).toBe(false);
  });

  it('checks multi payoffs against every correct id', () => {
    const multi = findingOf(CHECK_ID.sharedKey, [SONG], {
      format: CARD_FORMAT.multi,
      options: LABELS.map((label, index) => ({ id: 'abcd'[index] ?? '', label })),
      correctIds: ['a', 'b'],
    });

    expect(narrows(clueRuling(['c']), multi)).toBe(true);
    expect(narrows(clueRuling(['b']), multi)).toBe(false);
  });

  it('always accepts swipe payoffs', () => {
    const swipe = findingOf(CHECK_ID.decadeSong, [SONG], swipeAnswer(true));

    expect(narrows(clueRuling([]), swipe)).toBe(true);
  });
});
