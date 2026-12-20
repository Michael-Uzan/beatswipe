import { describe, expect, it } from 'vitest';

import type { GsbSong } from '../types/getsongbpm.types';
import { pickTempoMatch } from './pickTempoMatch';

function song(overrides: Partial<GsbSong> = {}): GsbSong {
  return { id: 's1', title: 'Yellow', artist: 'Coldplay', tempo: 87, keyOf: 'B', ...overrides };
}

const wanted = { artist: 'Coldplay', title: 'Yellow' };

describe('pickTempoMatch', () => {
  it('picks the matching song', () => {
    expect(pickTempoMatch(wanted, [song()])?.id).toBe('s1');
  });

  it('rejects the same title by another artist', () => {
    expect(pickTempoMatch(wanted, [song({ artist: 'Lil Peep' })])).toBeNull();
  });

  it('rejects a song with no tempo', () => {
    expect(pickTempoMatch(wanted, [song({ tempo: null })])).toBeNull();
  });

  it('accepts one artist of a duo credit', () => {
    const duo = { artist: 'Calvin Harris & Dua Lipa', title: 'One Kiss' };

    expect(
      pickTempoMatch(duo, [song({ title: 'One Kiss', artist: 'Calvin Harris' })]),
    ).not.toBeNull();
  });

  it('prefers the closer title when two songs qualify', () => {
    const songs = [song({ id: 'live', title: 'Yellow - Live' }), song({ id: 'studio' })];

    expect(pickTempoMatch(wanted, songs)?.id).toBe('studio');
  });
});
