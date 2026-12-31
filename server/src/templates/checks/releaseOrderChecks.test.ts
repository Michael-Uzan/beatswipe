import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { CHECK_ID, DIFFICULTY } from '../../consts/templates.consts';
import type { Finding } from '../../types/templates.types';
import { contextOf, expectCorrectByData, tracksWithYears } from './checks.fixtures';
import { decadeSong, oldestNewest, orderOfThree, tenYearsLater } from './releaseOrderChecks';

function swipes(findings: Finding[]): Finding[] {
  return findings.filter((finding) => finding.answer.format === CARD_FORMAT.swipe);
}

function truthOf(finding: Finding): boolean | null {
  return finding.answer.format === CARD_FORMAT.swipe ? finding.answer.truth : null;
}

describe('oldestNewest', () => {
  it('two songs tied for oldest give no oldest card', () => {
    const findings = oldestNewest(contextOf(tracksWithYears([1990, 1990, 2000, 2010, 2020])));

    expect(findings.some((finding) => finding.checkId === CHECK_ID.oldest)).toBe(false);
    expect(findings.some((finding) => finding.checkId === CHECK_ID.newest)).toBe(true);
  });

  it('one track with an unknown year means no oldest or newest claim', () => {
    expect(oldestNewest(contextOf(tracksWithYears([2000, 1985, null, 2020])))).toEqual([]);
  });

  it('the true oldest swipe names the oldest track and false ones name others', () => {
    const findings = swipes(oldestNewest(contextOf(tracksWithYears([2000, 1985, 2010, 2020]))));
    const oldest = findings.filter((finding) => finding.checkId === CHECK_ID.oldest);

    expect(
      oldest.filter((finding) => truthOf(finding)).map((finding) => finding.trackNumbers),
    ).toEqual([[2]]);
    expect(oldest.filter((finding) => truthOf(finding) === false)).toHaveLength(3);
  });

  it('the single-choice newest card has 4 options with the real newest correct', () => {
    const findings = oldestNewest(contextOf(tracksWithYears([2000, 1985, 2010, 2020, 1970])));
    const single = findings.find(
      (finding) =>
        finding.checkId === CHECK_ID.newest && finding.answer.format === CARD_FORMAT.single,
    );
    if (single?.answer.format !== CARD_FORMAT.single) {
      throw new Error('expected a single-choice newest finding');
    }
    const { options, correctId } = single.answer;
    const correct = options.find((option) => option.id === correctId);

    expect(options.map((option) => option.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(correct?.label).toBe('"Song 4"');
  });

  it('tracks without a trusted year are never used', () => {
    const findings = oldestNewest(contextOf(tracksWithYears([null, 1990, 2000, null, 2010])));
    const used = findings.flatMap((finding) => finding.trackNumbers);

    expect(used).not.toContain(1);
    expect(used).not.toContain(4);
  });
});

describe('orderOfThree', () => {
  it('orderOfThree wrong options are real wrong orders', () => {
    const findings = orderOfThree(contextOf(tracksWithYears([2001, 1980, 1995])));
    const [finding] = findings;
    if (finding?.answer.format !== CARD_FORMAT.single) {
      throw new Error('expected one single-choice finding');
    }
    const { options, correctId } = finding.answer;
    const labels = options.map((option) => option.label);

    expect(new Set(labels).size).toBe(4);
    expect(options.find((option) => option.id === correctId)?.label).toBe(
      '"Song 2" → "Song 3" → "Song 1"',
    );
  });

  it('three songs sharing a year give no order card', () => {
    expect(orderOfThree(contextOf(tracksWithYears([1990, 1990, 2000])))).toEqual([]);
  });
});

describe('tenYearsLater', () => {
  it('ten years later is skipped when it lands on the same year', () => {
    expect(tenYearsLater(contextOf(tracksWithYears([1990, 2000])))).toEqual([]);
  });

  it('is true only when the older song stays older after ten years', () => {
    const [far] = tenYearsLater(contextOf(tracksWithYears([1980, 2000])));
    const [close] = tenYearsLater(contextOf(tracksWithYears([1995, 2000])));

    expect(far && truthOf(far)).toBe(true);
    expect(close && truthOf(close)).toBe(false);
    expect(far?.trackNumbers).toEqual([1, 2]);
  });
});

describe('decadeSong', () => {
  it('a 1988 song is a near-miss false for 90s song', () => {
    const findings = decadeSong(contextOf(tracksWithYears([1988])));
    const nineties = findings.find((finding) => finding.slots.decade === '90s');

    expect(nineties && truthOf(nineties)).toBe(false);
    expect(nineties?.difficulty).toBe(DIFFICULTY.near);
  });

  it('a mid-decade song gives an obvious false and a true card', () => {
    const findings = decadeSong(contextOf(tracksWithYears([2005])));
    const truths = findings.map((finding) => [
      finding.slots.decade,
      truthOf(finding),
      finding.difficulty,
    ]);

    expect(truths).toContainEqual(['2000s', true, DIFFICULTY.obvious]);
    expect(truths).toContainEqual(['2010s', false, DIFFICULTY.obvious]);
    expect(truths).toContainEqual(['90s', false, DIFFICULTY.obvious]);
  });
});

describe('decadeSong multi', () => {
  it('asks once per decade and marks only songs from that decade, never an undated one', () => {
    const tracks = tracksWithYears([1981, 1985, 1989, 1992, 1995, 1999, null]);
    const seen = new Set<string>();
    for (let seed = 0; seed < 30; seed += 1) {
      const multis = decadeSong(contextOf(tracks, `d${seed}`)).filter(
        (finding) => finding.answer.format === CARD_FORMAT.multi,
      );

      expect(new Set(multis.map((finding) => finding.slots.decade)).size).toBe(multis.length);
      for (const finding of multis) {
        const decade = finding.slots.decade ?? '';
        const start = decade === '80s' ? 1980 : 1990;
        seen.add(decade);
        expect(finding.trackNumbers).not.toContain(7);
        expectCorrectByData(
          finding,
          tracks,
          (track) => track.year !== null && track.year >= start && track.year < start + 10,
        );
      }
    }

    expect([...seen].sort()).toEqual(['80s', '90s']);
  });
});
