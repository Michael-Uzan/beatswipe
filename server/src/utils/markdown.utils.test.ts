import { describe, expect, it } from 'vitest';

import { tableCell } from './markdown.utils';

describe('tableCell', () => {
  it('does not let a pipe or a newline break the table', () => {
    expect(tableCell('a | b\nc')).toBe('a \\| b c');
  });
});
