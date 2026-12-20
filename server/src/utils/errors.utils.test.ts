import { describe, expect, it } from 'vitest';

import { describeError } from './errors.utils';

function driverError(): Error {
  return Object.assign(new Error('secret host'), {
    name: 'MongoServerSelectionError',
    code: 'ECONNREFUSED',
  });
}

describe('describeError', () => {
  it('keeps the driver error name and code so startup failures are diagnosable', () => {
    const error = new Error('Could not connect to mongo at x', { cause: driverError() });
    const description = describeError(error);

    expect(description).toBe(
      'Could not connect to mongo at x [MongoServerSelectionError: ECONNREFUSED]',
    );
    expect(description).not.toContain('secret host');
  });

  it('shows only the cause name when the cause has no code', () => {
    const error = new Error('boom', { cause: new TypeError('hidden') });

    expect(describeError(error)).toBe('boom [TypeError]');
  });

  it('walks the whole cause chain so a wrapped http status still shows', () => {
    const status = Object.assign(new Error('status 503'), { name: 'HttpStatusError', code: 503 });
    const fetchFailed = new Error('MusicBrainz failed', { cause: status });
    const error = new Error('musicbrainz lookup failed', { cause: fetchFailed });

    expect(describeError(error)).toBe('musicbrainz lookup failed [Error] [HttpStatusError: 503]');
  });

  it('stringifies a non-error value instead of crashing', () => {
    expect(describeError('plain')).toBe('plain');
  });
});
