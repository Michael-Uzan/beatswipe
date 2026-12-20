import { describe, expect, it } from 'vitest';

import { DeezerError } from '../sources/deezer/DeezerError';
import { FakeDeezerClient, fakeDeezerTrack } from '../sources/deezer/FakeDeezerClient';
import type { DeezerTrack } from '../types/deezer.types';
import type { WantedTrack } from '../types/match.types';
import { looseQuery, strictQuery } from './deezerQuery';
import fixture from './matchTrack.fixture.json';
import { matchTrack } from './matchTrack';

interface FixtureCase {
  case: string;
  wanted: WantedTrack;
  strict: DeezerTrack[];
  loose: DeezerTrack[];
  expected: { deezerId: number; via: string } | null;
}

const cases = fixture as FixtureCase[];
const hurt = { artist: 'Johnny Cash', title: 'Hurt', durationSec: 216 };

function deezerFor(item: FixtureCase): FakeDeezerClient {
  return new FakeDeezerClient({
    [strictQuery(item.wanted)]: item.strict,
    [looseQuery(item.wanted)]: item.loose,
  });
}

describe('matchTrack', () => {
  it.each(cases)('$case', async (item) => {
    const match = await matchTrack(item.wanted, deezerFor(item), { allowSwap: true });
    const got = match ? { deezerId: match.track.deezerId, via: match.via } : null;

    expect(got).toEqual(item.expected);
  });

  it('does not search loose when strict is good', async () => {
    const deezer = new FakeDeezerClient({ [strictQuery(hurt)]: [fakeDeezerTrack()] });

    await matchTrack(hurt, deezer, { allowSwap: true });

    expect(deezer.queries).toHaveLength(1);
  });

  it('does not swap when allowSwap is false', async () => {
    const swapped = { artist: 'Hurt', title: 'Johnny Cash', durationSec: 216 };
    const deezer = new FakeDeezerClient({ [looseQuery(swapped)]: [fakeDeezerTrack()] });

    await expect(matchTrack(swapped, deezer, { allowSwap: false })).resolves.toBeNull();
    await expect(matchTrack(swapped, deezer, { allowSwap: true })).resolves.toMatchObject({
      via: 'swapped',
    });
  });

  it('passes a Deezer failure up', async () => {
    const deezer = new FakeDeezerClient({
      [strictQuery(hurt)]: new DeezerError('deezer search failed'),
    });

    await expect(matchTrack(hurt, deezer, { allowSwap: true })).rejects.toBeInstanceOf(DeezerError);
  });
});
