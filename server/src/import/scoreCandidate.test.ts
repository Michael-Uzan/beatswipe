import { describe, expect, it } from 'vitest';

import { fakeDeezerTrack } from '../sources/deezer/FakeDeezerClient';
import { pickBest, scoreCandidate } from './scoreCandidate';

const hurt = { artist: 'Johnny Cash', title: 'Hurt', durationSec: 216 };

describe('scoreCandidate', () => {
  it('penalizes a karaoke version the user did not ask for', () => {
    const karaoke = fakeDeezerTrack({ title: 'Hurt (Karaoke Version)', titleShort: 'Hurt' });

    expect(scoreCandidate(hurt, karaoke)).toBeLessThan(scoreCandidate(hurt, fakeDeezerTrack()));
    expect(scoreCandidate(hurt, karaoke)).toBeLessThan(0.76);
  });

  it('keeps a live version when the title says live', () => {
    const wanted = { ...hurt, title: 'Hurt (Live)' };
    const live = fakeDeezerTrack({ title: 'Hurt (Live)', titleShort: 'Hurt (Live)' });

    expect(scoreCandidate(wanted, live)).toBe(1);
  });

  it('ignores a feat. credit that Deezer leaves in title_short', () => {
    const wanted = { artist: 'LISA', title: 'BORN AGAIN', durationSec: 231 };
    const track = fakeDeezerTrack({
      artist: 'LISA',
      title: 'Born Again (feat. Doja Cat & RAYE)',
      titleShort: 'Born Again (feat. Doja Cat & RAYE)',
      durationSec: 231,
    });

    expect(scoreCandidate(wanted, track)).toBe(1);
  });

  it('does not penalize a band whose name is a version marker', () => {
    const wanted = { artist: 'Live', title: 'Lightning Crashes', durationSec: 325 };
    const track = fakeDeezerTrack({
      artist: 'Live',
      title: 'Lightning Crashes',
      titleShort: 'Lightning Crashes',
      durationSec: 325,
    });

    expect(scoreCandidate(wanted, track)).toBe(1);
  });

  it('matches one artist of a duo credit', () => {
    const wanted = { artist: 'sma$her & MC DA$ILVA', title: 'BAILA LENTO', durationSec: 85 };
    const track = fakeDeezerTrack({ artist: 'sma$her', title: 'BAILA LENTO', durationSec: 84 });

    expect(scoreCandidate(wanted, track)).toBe(1);
  });

  it('a two-letter artist part does not earn full artist credit', () => {
    const wanted = { artist: 'DJ & Someone', title: 'Hurt', durationSec: 216 };
    const track = fakeDeezerTrack({ artist: 'DJ Snake' });

    expect(scoreCandidate(wanted, track)).toBeLessThan(0.75);
  });

  it('still credits a short artist name that matches exactly', () => {
    const wanted = { artist: 'MØ & Major Lazer', title: 'Hurt', durationSec: 216 };

    expect(scoreCandidate(wanted, fakeDeezerTrack({ artist: 'MØ' }))).toBe(1);
  });

  it('strips the feat credit on every call, not every other call', () => {
    const wanted = { artist: 'LISA', title: 'BORN AGAIN', durationSec: 231 };
    const track = fakeDeezerTrack({
      artist: 'LISA',
      title: 'Born Again (feat. Doja Cat)',
      titleShort: 'Born Again (feat. Doja Cat)',
      durationSec: 231,
    });
    const scores = [1, 2, 3].map(() => scoreCandidate(wanted, track));

    expect(scores).toEqual([1, 1, 1]);
  });

  it('full duration score within 5 seconds, none past 30', () => {
    const near = scoreCandidate({ ...hurt, durationSec: 221 }, fakeDeezerTrack());
    const far = scoreCandidate({ ...hurt, durationSec: 247 }, fakeDeezerTrack());

    expect(near).toBe(1);
    expect(far).toBe(0.9);
  });

  it('half duration score when YouTube has no duration', () => {
    expect(scoreCandidate({ ...hurt, durationSec: 0 }, fakeDeezerTrack())).toBe(0.95);
  });
});

describe('pickBest', () => {
  it('breaks a tie with the higher Deezer rank', () => {
    const low = fakeDeezerTrack({ deezerId: 1, rank: 10 });
    const high = fakeDeezerTrack({ deezerId: 2, rank: 900 });

    expect(pickBest(hurt, [low, high])?.track.deezerId).toBe(2);
  });

  it('returns null when the best is below the minimum score', () => {
    const other = fakeDeezerTrack({
      artist: 'Billie Eilish',
      title: 'Ocean Eyes',
      titleShort: 'Ocean Eyes',
    });

    expect(pickBest(hurt, [other])).toBeNull();
    expect(pickBest(hurt, [])).toBeNull();
  });
});
