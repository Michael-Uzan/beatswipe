import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { CHECK_ID } from '../../consts/templates.consts';
import type { Finding, QuizTrack } from '../../types/templates.types';
import { contextOf, quizTrack } from './checks.fixtures';
import { footballTeamWriters, manyWriters, sameProducer, wroteAlone } from './creditChecks';
import { sharedWriter } from './sharedWriterChecks';

const TWELVE = Array.from({ length: 12 }, (_, index) => `Writer ${index}`);

function credited(
  number: number,
  writers: string[] | null,
  overrides: Partial<QuizTrack> = {},
): QuizTrack {
  return quizTrack(number, { writers, ...overrides });
}

function swipeTruths(findings: Finding[]): (boolean | null)[] {
  return findings.map((finding) =>
    finding.answer.format === CARD_FORMAT.swipe ? finding.answer.truth : null,
  );
}

describe('credit checks', () => {
  it('one-way credit checks never produce a false statement', () => {
    const tracks = [
      credited(1, ['Solo Artist'], { artist: 'Solo Artist' }),
      credited(2, ['A', 'B']),
      credited(3, ['A', 'C', 'D', 'E'], { producers: ['Max'] }),
      credited(4, TWELVE, { producers: ['Max'] }),
      credited(5, ['F'], { producers: ['Other'] }),
    ];
    const context = contextOf(tracks);
    const checks = [manyWriters, footballTeamWriters, wroteAlone, sameProducer];
    const swipes = [...checks.flatMap((check) => check(context)), ...sharedWriter(context)].filter(
      (finding) => finding.answer.format === CARD_FORMAT.swipe,
    );

    expect(swipes.length).toBeGreaterThan(0);
    expect(swipeTruths(swipes).every((truth) => truth === true)).toBe(true);
  });

  it('counts writers against 4 and against a football team', () => {
    const context = contextOf([
      credited(1, ['A', 'B', 'C']),
      credited(2, ['A', 'B', 'C', 'D']),
      credited(3, TWELVE),
    ]);

    expect(manyWriters(context).map((finding) => finding.trackNumbers[0])).toEqual([2, 3]);
    expect(footballTeamWriters(context).map((finding) => finding.trackNumbers[0])).toEqual([3]);
  });

  it('a band whose members wrote the song never gets wroteAlone', () => {
    const band = credited(1, ['Freddie Mercury'], { artist: 'Queen' });
    const solo = credited(2, ['Billie Eilish'], { artist: 'Billie Eilish' });

    expect(wroteAlone(contextOf([band, solo])).map((finding) => finding.trackNumbers)).toEqual([
      [2],
    ]);
  });

  it('same producer matches names case- and accent-insensitively', () => {
    const tracks = [
      credited(1, null, { producers: ['Max Martin'] }),
      credited(2, null, { producers: ['max martín'] }),
    ];
    const [finding] = sameProducer(contextOf(tracks));

    expect(finding?.trackNumbers).toEqual([1, 2]);
    expect(finding?.slots.producer).toBe('Max Martin');
  });

  it('a track with unknown writers is never a sharedWriter option', () => {
    const tracks = [
      credited(1, ['Ann', 'Bo']),
      credited(2, ['Ann']),
      credited(3, null),
      credited(4, ['Cy']),
      credited(5, ['Dee']),
      credited(6, null),
    ];
    const multi = sharedWriter(contextOf(tracks)).find(
      (finding) => finding.answer.format === CARD_FORMAT.multi,
    );
    if (multi?.answer.format !== CARD_FORMAT.multi) {
      throw new Error('expected a multi finding');
    }
    const labels = multi.answer.options.map((option) => option.label);

    expect(labels).not.toContain('"Song 3"');
    expect(labels).not.toContain('"Song 6"');
    expect(multi.checkId).toBe(CHECK_ID.sharedWriter);
  });

  it('shared writer multi wrong options share no writer with anyone shown', () => {
    const tracks = [
      credited(1, ['Ann']),
      credited(2, ['Ann']),
      credited(3, ['Bo']),
      credited(4, ['Bo']),
      credited(5, ['Cy']),
    ];
    const multis = sharedWriter(contextOf(tracks)).filter(
      (finding) => finding.answer.format === CARD_FORMAT.multi,
    );

    for (const multi of multis) {
      if (multi.answer.format !== CARD_FORMAT.multi) {
        continue;
      }

      const { options, correctIds } = multi.answer;
      const wrong = options
        .filter((option) => !correctIds.includes(option.id))
        .map((option) => option.label);

      expect(correctIds).toHaveLength(2);
      expect(options).toHaveLength(4);
      expect(wrong).not.toEqual(expect.arrayContaining(['"Song 3"', '"Song 4"']));
      expect(wrong).not.toEqual(expect.arrayContaining(['"Song 1"', '"Song 2"']));
    }
  });
});
