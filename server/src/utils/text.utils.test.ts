import { describe, expect, it } from 'vitest';

import { collapseWhitespace, normalizeForCompare, unquoted } from './text.utils';

describe('unquoted', () => {
  it('strips wrapping quotes only', () => {
    expect(unquoted('"Heroes"')).toBe('Heroes');
    expect(unquoted('“Heroes”')).toBe('Heroes');
    expect(unquoted('Say "Hi" Now')).toBe('Say "Hi" Now');
  });
});

describe('collapseWhitespace', () => {
  it('trims and squeezes inner runs', () => {
    expect(collapseWhitespace('  A \t  B\n')).toBe('A B');
  });
});

describe('normalizeForCompare', () => {
  it('ignores curly quotes, dashes and case', () => {
    expect(normalizeForCompare('“Don’t Stop Me Now” – Queen')).toBe('dont stop me now queen');
  });

  it('strips diacritics so Beyoncé matches Beyonce', () => {
    expect(normalizeForCompare('Beyoncé')).toBe('beyonce');
  });

  it('collapses whitespace', () => {
    expect(normalizeForCompare('  A   B ')).toBe('a b');
  });

  it('treats a slash as a space so AC/DC matches ac dc', () => {
    expect(normalizeForCompare('AC/DC')).toBe('ac dc');
  });
});
