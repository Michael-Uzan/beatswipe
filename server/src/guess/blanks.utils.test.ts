import { describe, expect, it } from 'vitest';

import { blanksOf } from './blanks.utils';

describe('blanksOf', () => {
  it('does not leak letters before they are due', () => {
    expect(blanksOf('Zombie', false)).toBe('______');
    expect(blanksOf('In the End', false)).toBe('__ ___ ___');
  });

  it('shows the first and last letter of a long word, lowercase', () => {
    expect(blanksOf('Zombie', true)).toBe('z____e');
  });

  it('does not give away a short word by showing both ends', () => {
    expect(blanksOf('In the End', true)).toBe('i_ t__ e__');
  });

  it('does not blank the apostrophe or count it as a letter', () => {
    expect(blanksOf("Don't Cha", true)).toBe("d__'t c__");
  });

  it('does not treat digits as punctuation', () => {
    expect(blanksOf('1979', true)).toBe('1__9');
  });

  it('does not add a blank for a decomposed accent', () => {
    expect(blanksOf('Beyoncé'.normalize('NFD'), false)).toBe('_______');
  });
});
