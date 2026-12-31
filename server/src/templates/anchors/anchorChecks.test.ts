import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { MEASURE_UNIT } from '../../consts/anchor.consts';
import type { CheckContext } from '../../types/templates.types';
import { createRng } from '../../utils/random.utils';
import { quizTrack, TEST_YEAR } from '../checks/checks.fixtures';
import { ANCHOR_CHECKS } from './anchorChecks';
import {
  TEST_ANCHORS,
  TEST_LAUNCH,
  TEST_PACE,
  TEST_SILENCE,
  TEST_STRINGS,
} from './anchors.fixtures';

const TRACKS = [
  quizTrack(1, { bpm: 110, year: 1975, durationSec: 400 }),
  quizTrack(2, { bpm: 108, year: 1970, durationSec: 90 }),
  quizTrack(3, { bpm: 150, year: 2000, durationSec: 200 }),
  quizTrack(4, { bpm: 160, year: 2010, durationSec: 210 }),
  quizTrack(5, { year: 2015, durationSec: 220 }),
  quizTrack(6, { bpm: 70, year: 1990, durationSec: 230 }),
];

function contextWith(anchors = TEST_ANCHORS): CheckContext {
  return { tracks: TRACKS, currentYear: TEST_YEAR, rng: createRng('anchors'), anchors };
}

describe('ANCHOR_CHECKS', () => {
  it('multi options are only tracks that have the measure', () => {
    const findings = ANCHOR_CHECKS.flatMap((check) => check(contextWith([TEST_PACE])));
    const multi = findings.find((finding) => finding.answer.format === CARD_FORMAT.multi);
    if (multi?.answer.format !== CARD_FORMAT.multi) {
      throw new Error('expected a multi finding');
    }

    expect(multi.answer.options.map((option) => option.label)).not.toContain('"Song 5"');
    expect(multi.trackNumbers).not.toContain(5);
    expect(multi.anchorId).toBe(TEST_PACE.id);
  });

  it('anchor multis are not stuck at two correct', () => {
    const counts = new Set<number>();
    for (let seed = 0; seed < 60; seed += 1) {
      const ctx = { ...contextWith(), rng: createRng(`many-${seed}`) };
      for (const { answer } of ANCHOR_CHECKS.flatMap((check) => check(ctx))) {
        if (answer.format === CARD_FORMAT.multi) {
          counts.add(answer.correctIds.length);
        }
      }
    }

    expect([...counts]).toContain(3);
  });

  it('a fact anchor never makes a card', () => {
    const findings = ANCHOR_CHECKS.flatMap((check) => check(contextWith([TEST_SILENCE])));

    expect(findings).toEqual([]);
  });

  it('every anchor finding names its anchor and world', () => {
    const findings = ANCHOR_CHECKS.flatMap((check) => check(contextWith()));
    const formats = new Set(findings.map((finding) => finding.answer.format));

    expect(
      findings.every((finding) => finding.anchorId !== null && finding.anchorWorld !== null),
    ).toBe(true);
    expect([...formats].sort()).toEqual(
      [CARD_FORMAT.multi, CARD_FORMAT.single, CARD_FORMAT.swipe].sort(),
    );
  });

  it("a person anchor names each song's artist; other anchors keep the short label", () => {
    const person = { ...TEST_LAUNCH, artist: 'Taylor Swift' };
    const measured = (anchor = TEST_LAUNCH) =>
      ANCHOR_CHECKS.flatMap((check) => check(contextWith([anchor]))).map(
        (finding) => finding.slots.measure ?? '',
      );
    const songs = (labels: string[]) => labels.filter((label) => label.startsWith('"Song'));

    expect(songs(measured(person)).every((label) => / by Artist \d$/.test(label))).toBe(true);
    expect(songs(measured(person)).length).toBeGreaterThan(0);
    expect(songs(measured()).every((label) => /^"Song \d"$/.test(label))).toBe(true);
  });

  it('only a birth-year anchor names the artist', () => {
    const pace = { ...TEST_PACE, artist: 'Taylor Swift' };
    const labels = ANCHOR_CHECKS.flatMap((check) => check(contextWith([pace])))
      .map((finding) => finding.slots.measure ?? '')
      .filter((label) => label.startsWith('"Song'));

    expect(labels.length).toBeGreaterThan(0);
    expect(labels.some((label) => label.includes(' by '))).toBe(false);
  });

  it('no anchors, no anchor cards', () => {
    expect(ANCHOR_CHECKS.flatMap((check) => check(contextWith([])))).toEqual([]);
  });

  it('no single/multi anchor card is built on writer counts (wrong options would rest on missing credits)', () => {
    const credited = [1, 1, 2, 7, 9, 13].map((count, index) =>
      quizTrack(index + 1, { writers: Array.from({ length: count }, (_, writer) => `W${writer}`) }),
    );
    const ctx = { ...contextWith([TEST_STRINGS]), tracks: credited };
    const choices = ANCHOR_CHECKS.flatMap((check) => check(ctx)).filter(
      (finding) =>
        finding.answer.format !== CARD_FORMAT.swipe && finding.slots.unit === MEASURE_UNIT.writers,
    );

    expect(choices).toEqual([]);
  });
});
