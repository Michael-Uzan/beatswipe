import { describe, expect, it } from 'vitest';

import { redactUrl } from './redactUrl.utils';

describe('redactUrl', () => {
  it('hides user and password', () => {
    expect(redactUrl('mongodb://user:pw@host:27017/db')).toBe('mongodb://***@host:27017/db');
  });

  it('keeps urls without credentials unchanged', () => {
    expect(redactUrl('redis://localhost:6379')).toBe('redis://localhost:6379');
  });

  it('does not throw on garbage input', () => {
    expect(redactUrl('not a url :: user:pw@')).toBe('<invalid url>');
  });
});
