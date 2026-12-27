import { describe, expect, it } from 'vitest';

import { TOPIC } from '@beatswipe/shared';

import { ANCHOR_KIND, MEASURE_UNIT } from '../../consts/anchor.consts';
import { quizTrack, TEST_YEAR } from '../checks/checks.fixtures';
import { measuresOf } from './measuresOf';

const TRACKS = [
  quizTrack(1, { durationSec: 200, year: 1990, bpm: 128, writers: ['A', 'B'] }),
  quizTrack(2, { durationSec: 100, year: 2000 }),
  quizTrack(3, { durationSec: 300, chorus: ['go go go', 'stop'] }),
];

function find(unit: string, label: string): number | undefined {
  return measuresOf(TRACKS, TEST_YEAR).find(
    (measure) => measure.unit === unit && measure.label === label,
  )?.value;
}

describe('measuresOf', () => {
  it('builds group durations: shortest, longest, back to back and the whole playlist', () => {
    expect(find(MEASURE_UNIT.seconds, 'the shortest song here')).toBe(100);
    expect(find(MEASURE_UNIT.seconds, 'the longest song here')).toBe(300);
    expect(find(MEASURE_UNIT.seconds, '"Song 1", "Song 2" and "Song 3" back to back')).toBe(600);
    expect(find(MEASURE_UNIT.seconds, 'this whole playlist')).toBe(600);
  });

  it('only tracks with the data get a measure', () => {
    const measures = measuresOf(TRACKS, TEST_YEAR);
    const rates = measures.filter((measure) => measure.kind === ANCHOR_KIND.rate);
    const writers = measures.filter((measure) => measure.unit === MEASURE_UNIT.writers);

    expect(rates.map((measure) => measure.trackNumbers)).toEqual([[1]]);
    expect(writers.map((measure) => [measure.value, measure.topic])).toEqual([
      [2, TOPIC.artistsCredits],
    ]);
  });

  it('ages, gaps, chorus words and distances are computed from the track', () => {
    expect(find(MEASURE_UNIT.yearsOld, '"Song 1"')).toBe(TEST_YEAR - 1990);
    expect(find(MEASURE_UNIT.yearsApart, 'the gap between "Song 1" and "Song 2"')).toBe(10);
    expect(find(MEASURE_UNIT.chorusWords, '"Song 3"')).toBe(2);
    expect(find(MEASURE_UNIT.soundMetres, '"Song 2"')).toBe(34_300);
    expect(find(MEASURE_UNIT.walkingMetres, '"Song 2"')).toBe(139);
    expect(find(MEASURE_UNIT.wholeMinutes, '"Song 1"')).toBe(3);
  });
});
