import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { KEY_MODE } from '../../consts/enrich.consts';
import type { Finding, QuizTrack } from '../../types/templates.types';
import { contextOf, expectCorrectByData, quizTrack } from './checks.fixtures';
import { cprTempo, dancefloorStops, djMix, houseTempo, runTempo } from './tempoChecks';

function truthOf(finding: Finding | undefined): boolean | null {
  return finding?.answer.format === CARD_FORMAT.swipe ? finding.answer.truth : null;
}

function withBpm(bpms: number[]): QuizTrack[] {
  return bpms.map((bpm, index) => quizTrack(index + 1, { bpm }));
}

function keyed(number: number, bpm: number, tonic: string): QuizTrack {
  return quizTrack(number, { bpm, key: { tonic, mode: KEY_MODE.major } });
}

describe('single-song tempo checks', () => {
  it('a 118 bpm song gives no cpr card (inside the 3 bpm margin of 120)', () => {
    expect(cprTempo(contextOf(withBpm([118])))).toEqual([]);
  });

  it('cpr is true well inside 100–120 and false well outside', () => {
    expect(truthOf(cprTempo(contextOf(withBpm([110])))[0])).toBe(true);
    expect(truthOf(cprTempo(contextOf(withBpm([90])))[0])).toBe(false);
  });

  it('run tempo skips songs within 5 bpm of 150', () => {
    expect(runTempo(contextOf(withBpm([153, 146])))).toEqual([]);
    expect(truthOf(runTempo(contextOf(withBpm([170])))[0])).toBe(true);
  });

  it('run tempo multi never offers a song within 5 bpm of 150, and marks only the faster ones', () => {
    const tracks = withBpm([170, 180, 190, 145, 150, 155, 100, 120, 130]);
    let made = 0;
    for (let seed = 0; seed < 30; seed += 1) {
      const multis = runTempo(contextOf(tracks, `r${seed}`)).filter(
        (finding) => finding.answer.format === CARD_FORMAT.multi,
      );

      expect(multis.length).toBeLessThanOrEqual(1);
      for (const finding of multis) {
        made += 1;
        expect(finding.trackNumbers.filter((number) => [4, 5, 6].includes(number))).toEqual([]);
        expectCorrectByData(finding, tracks, (track) => (track.bpm ?? 0) > 150);
      }
    }

    expect(made).toBeGreaterThan(0);
  });

  it('house tempo is true at 125 and skipped at 121', () => {
    expect(truthOf(houseTempo(contextOf(withBpm([125])))[0])).toBe(true);
    expect(houseTempo(contextOf(withBpm([121])))).toEqual([]);
  });
});

describe('pair tempo checks', () => {
  it('dancefloor stops is only false when tempos are within 5%', () => {
    expect(truthOf(dancefloorStops(contextOf(withBpm([100, 104])))[0])).toBe(false);
    expect(dancefloorStops(contextOf(withBpm([100, 110])))).toEqual([]);
    expect(truthOf(dancefloorStops(contextOf(withBpm([100, 130])))[0])).toBe(true);
  });

  it('djMix false needs an 8% gap or a key clash', () => {
    const smooth = djMix(contextOf([keyed(1, 120, 'C'), keyed(2, 122, 'G')]));
    const between = djMix(contextOf([keyed(1, 120, 'C'), keyed(2, 126, 'G')]));
    const farTempo = djMix(contextOf([keyed(1, 120, 'C'), keyed(2, 140, 'G')]));
    const clash = djMix(contextOf([keyed(1, 120, 'C'), keyed(2, 121, 'D')]));

    expect(truthOf(smooth[0])).toBe(true);
    expect(between).toEqual([]);
    expect(truthOf(farTempo[0])).toBe(false);
    expect(truthOf(clash[0])).toBe(false);
  });

  it('djMix skips songs without a key', () => {
    expect(djMix(contextOf(withBpm([120, 121])))).toEqual([]);
  });
});
