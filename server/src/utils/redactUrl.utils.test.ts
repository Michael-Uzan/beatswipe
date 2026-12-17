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

  it('hides credentials in a multi-host mongo url', () => {
    const url = 'mongodb://u:pw@h1:27017,h2:27017/db?replicaSet=rs';

    expect(redactUrl(url)).toBe('mongodb://***@h1:27017,h2:27017/db?replicaSet=rs');
  });

  it('hides a password that itself contains @', () => {
    expect(redactUrl('redis://:p@ss@host:6379')).toBe('redis://***@host:6379');
  });
});
