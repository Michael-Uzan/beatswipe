import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { createRng } from '../../utils/random.utils';

import { pickMany, quotedTitle } from './checks.utils';

describe('quotedTitle', () => {
  it('quotes a plain title and drops tags', () => {
    expect(quotedTitle('Hurt (Remastered 2011)')).toBe('"Hurt"');
  });

  it('does not double the quotes of a quoted title', () => {
    expect(quotedTitle('"Heroes"')).toBe('"Heroes"');
  });
});

describe('pickMany', () => {
  const correct = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
  const wrong = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'];
  const seeds = Array.from({ length: 1000 }, (_, index) => `many-${index}`);

  // How many of the shown options are correct; null when no card is made.
  function correctCount(right: string[], others: string[], seed: string): number | null {
    const answer = pickMany(right, others, createRng(seed));
    if (answer?.format !== CARD_FORMAT.multi) {
      return null;
    }
    const shown = answer.options.filter((option) => right.includes(option.label));

    expect(answer.options).toHaveLength(4);
    expect(answer.correctIds).toEqual(shown.map((option) => option.id));

    return shown.length;
  }

  it('does not always ask for two: 2, 3 and 4 correct all happen, 4 about 1 time in 5', () => {
    const counts = seeds.map((seed) => correctCount(correct, wrong, seed));
    const fourShare = counts.filter((count) => count === 4).length / seeds.length;

    expect([...new Set(counts)].sort()).toEqual([2, 3, 4]);
    expect(fourShare).toBeGreaterThan(0.15);
    expect(fourShare).toBeLessThan(0.25);
  });

  it('does not turn every card into "all of them" when no option is wrong', () => {
    const counts = seeds.map((seed) => correctCount(correct, [], seed));
    const made = counts.filter((count) => count !== null);

    expect(made.length).toBeGreaterThan(0);
    expect(made.length).toBeLessThan(seeds.length / 2);
    expect(new Set(made)).toEqual(new Set([4]));
  });

  it('skips counts that either list cannot fill', () => {
    const twoRight = seeds.map((seed) => correctCount(['c1', 'c2'], wrong, seed));
    const oneWrong = seeds.map((seed) => correctCount(correct, ['w1'], seed));

    expect(new Set(twoRight)).toEqual(new Set([2]));
    // 4 has no wrong option, so only the share that hits it makes it; 3 needs exactly one.
    expect(new Set(oneWrong)).toEqual(new Set([3, 4]));
  });

  it('makes no card from a single correct option', () => {
    expect(seeds.every((seed) => correctCount(['c1'], wrong, seed) === null)).toBe(true);
  });

  it('does not always show the same correct songs', () => {
    const shown = seeds.flatMap((seed) => {
      const answer = pickMany(correct, wrong, createRng(seed));

      return answer?.format === CARD_FORMAT.multi ? answer.options.map((one) => one.label) : [];
    });

    expect(correct.every((label) => shown.includes(label))).toBe(true);
  });
});
