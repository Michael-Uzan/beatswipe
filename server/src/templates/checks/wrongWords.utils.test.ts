import { describe, expect, it } from 'vitest';

import { createRng } from '../../utils/random.utils';
import { isSameWord, wrongWords } from './wrongWords.utils';

const SEEDS = Array.from({ length: 60 }, (_, index) => `w${index}`);

function picks(answer: string, pool: string[]): string[][] {
  return SEEDS.map((seed) => wrongWords(answer, pool, createRng(seed)));
}

describe('isSameWord', () => {
  it.each([
    ['change', 'changes'],
    ['change', 'changing'],
    ['love', 'loved'],
    ['love', 'lovely'],
    ['running', 'runs'],
    ['cry', 'cried'],
    ['dancing', 'dances'],
    ['wish', 'wishes'],
  ])('%s and %s are one word, so one can never be offered against the other', (first, second) => {
    expect(isSameWord(first, second)).toBe(true);
    expect(isSameWord(second, first)).toBe(true);
  });

  it.each([
    ['ring', 'rang'],
    ['thing', 'think'],
    ['star', 'start'],
    ['water', 'waiter'],
  ])('%s and %s stay two words', (first, second) => {
    expect(isSameWord(first, second)).toBe(false);
  });
});

describe('wrongWords', () => {
  it.each([
    ['falling', ['turning', 'waiting', 'burning', 'calling'], ['river', 'stone', 'glass']],
    ['painted', ['wanted', 'sailed', 'burned', 'called'], ['river', 'stone', 'glass']],
    ['softly', ['lonely', 'lovely', 'friendly', 'silly'], ['river', 'stone', 'glass']],
    ['rivers', ['stones', 'doors', 'boats', 'walls'], ['meadow', 'harbour', 'glass']],
    ['river', ['stone', 'glass', 'water', 'bridge'], ['falling', 'painted', 'doors']],
  ])('a wrong word for "%s" ends the way the answer does', (answer, alike, unlike) => {
    for (const chosen of picks(answer, [...unlike, ...alike])) {
      expect(chosen).toHaveLength(3);
      expect(chosen.filter((word) => !alike.includes(word))).toEqual([]);
    }
  });

  it('a much longer or shorter word loses to ones of a similar length', () => {
    const pool = ['constellation', 'kaleidoscope', 'stone', 'glass', 'water'];

    for (const chosen of picks('river', pool)) {
      expect([...chosen].sort()).toEqual(['glass', 'stone', 'water']);
    }
  });

  it('keeps the card when fewer than three words end alike', () => {
    for (const chosen of picks('falling', ['turning', 'river', 'stone', 'glass'])) {
      expect(chosen).toHaveLength(3);
      expect(chosen).toContain('turning');
    }
  });

  it('never offers another form of the answer, not even to fill up', () => {
    for (const chosen of picks('change', ['changes', 'changing', 'river', 'stone', 'glass'])) {
      expect([...chosen].sort()).toEqual(['glass', 'river', 'stone']);
    }
  });

  it('does not offer two forms of one wrong word', () => {
    for (const chosen of picks('river', ['stone', 'stones', 'glass', 'water'])) {
      expect(chosen.filter((word) => word.startsWith('stone'))).toHaveLength(1);
    }
  });

  it('the same answer gets different wrong words on different seeds', () => {
    const pool = ['stone', 'glass', 'water', 'bridge', 'tower', 'field'];

    expect(new Set(picks('river', pool).map((chosen) => chosen.join())).size).toBeGreaterThan(5);
  });
});
