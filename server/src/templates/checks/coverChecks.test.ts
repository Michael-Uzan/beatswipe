import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import type { Finding, QuizTrack } from '../../types/templates.types';
import { contextOf, quizTrack } from './checks.fixtures';
import { basedOn, isCover, whichIsCover } from './coverChecks';

function cover(number: number, original: string[] = ['Original Song']): QuizTrack {
  return quizTrack(number, { isCover: true, basedOn: original, writers: ['Someone Else'] });
}

function strongOriginal(number: number): QuizTrack {
  return quizTrack(number, { isCover: false, basedOn: [], writers: [`Artist ${number}`] });
}

function truthOf(finding: Finding | undefined): boolean | null {
  return finding?.answer.format === CARD_FORMAT.swipe ? finding.answer.truth : null;
}

describe('cover checks', () => {
  it('isCover only states covers, never that a song is not one', () => {
    const findings = isCover(contextOf([cover(1), strongOriginal(2), quizTrack(3)]));

    expect(findings.map((finding) => [finding.trackNumbers[0], truthOf(finding)])).toEqual([
      [1, true],
    ]);
  });

  it('which-is-cover uses only strong originals as wrong options', () => {
    const weakOriginal = quizTrack(5, { isCover: false, writers: ['Hired Writer'] });
    const unknown = quizTrack(6);
    const tracks = [
      cover(1),
      strongOriginal(2),
      strongOriginal(3),
      strongOriginal(4),
      weakOriginal,
      unknown,
    ];
    const [finding] = whichIsCover(contextOf(tracks));
    if (finding?.answer.format !== CARD_FORMAT.single) {
      throw new Error('expected a single-choice finding');
    }
    const labels = finding.answer.options.map((option) => option.label);

    expect(labels.sort()).toEqual(['"Song 1"', '"Song 2"', '"Song 3"', '"Song 4"']);
  });

  it('no which-is-cover card without three strong originals', () => {
    const tracks = [
      cover(1),
      strongOriginal(2),
      strongOriginal(3),
      quizTrack(4, { isCover: false }),
    ];

    expect(whichIsCover(contextOf(tracks))).toEqual([]);
  });

  it('basedOn false uses another real title, never an invented one', () => {
    const tracks = [
      cover(1, ['Hallelujah']),
      strongOriginal(2),
      strongOriginal(3),
      strongOriginal(4),
    ];
    const realTitles = new Set(['"Hallelujah"', '"Song 1"', '"Song 2"', '"Song 3"', '"Song 4"']);
    const findings = basedOn(contextOf(tracks));
    const falseSwipe = findings.find((finding) => truthOf(finding) === false);

    expect(findings.find((finding) => truthOf(finding))?.slots.original).toBe('"Hallelujah"');
    expect(realTitles.has(falseSwipe?.slots.original ?? '')).toBe(true);
    expect(falseSwipe?.slots.original).not.toBe('"Hallelujah"');
  });

  it('basedOn single offers the real original among other real titles', () => {
    const tracks = [
      cover(1, ['Hallelujah']),
      strongOriginal(2),
      strongOriginal(3),
      strongOriginal(4),
    ];
    const single = basedOn(contextOf(tracks)).find(
      (finding) => finding.answer.format === CARD_FORMAT.single,
    );
    if (single?.answer.format !== CARD_FORMAT.single) {
      throw new Error('expected a single-choice finding');
    }
    const { options, correctId } = single.answer;

    expect(options.find((option) => option.id === correctId)?.label).toBe('"Hallelujah"');
    expect(new Set(options.map((option) => option.label)).size).toBe(4);
  });

  it('a track whose own title matches its original is not a wrong answer for itself', () => {
    const tracks = [cover(1, ['Song 1']), strongOriginal(2)];
    const falseSwipes = basedOn(contextOf(tracks)).filter((finding) => truthOf(finding) === false);

    expect(falseSwipes.every((finding) => finding.slots.original !== '"Song 1"')).toBe(true);
  });

  it('a based-on card never offers the song itself', () => {
    const tracks = [
      quizTrack(1, {
        title: 'Bitter Sweet Symphony (Radio Edit)',
        label: '"Bitter Sweet Symphony"',
        basedOn: ['The Last Time'],
      }),
      quizTrack(2, { title: 'Bitter Sweet Symphony', label: '"Bitter Sweet Symphony"' }),
      strongOriginal(3),
      strongOriginal(4),
      strongOriginal(5),
    ];
    const findings = ['a', 'b', 'c', 'd', 'e', 'f'].flatMap((seed) =>
      basedOn(contextOf(tracks, seed)),
    );
    const labels = findings.flatMap((finding) =>
      finding.answer.format === CARD_FORMAT.single
        ? finding.answer.options.map((option) => option.label)
        : [finding.slots.original ?? ''],
    );

    expect(findings.length).toBeGreaterThan(0);
    expect(labels).not.toContain('"Bitter Sweet Symphony"');
  });

  it('based-on options are short quoted titles', () => {
    const tracks = [
      quizTrack(1, {
        title: 'Crazy In Love (feat. JAŸ-Z)',
        isCover: true,
        basedOn: ['Are You My Woman? (Tell Me So)'],
      }),
      strongOriginal(2),
      strongOriginal(3),
      strongOriginal(4),
    ];
    const single = basedOn(contextOf(tracks)).find(
      (finding) => finding.answer.format === CARD_FORMAT.single,
    );
    if (single?.answer.format !== CARD_FORMAT.single) {
      throw new Error('expected a single-choice finding');
    }
    const { options, correctId } = single.answer;

    expect(options.find((option) => option.id === correctId)?.label).toBe('"Are You My Woman?"');
    expect(options.every((option) => /^".+"$/.test(option.label))).toBe(true);
    expect(options.some((option) => option.label.includes('feat.'))).toBe(false);
  });
});
