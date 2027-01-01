import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { CHECK_ID } from '../../consts/templates.consts';
import type { Finding, QuizTrack } from '../../types/templates.types';
import { contextOf, quizTrack } from './checks.fixtures';
import { createRng } from '../../utils/random.utils';
import { fitsRules, RELAX_LEVELS } from '../pick/pickRules';
import { PLAIN_MIX } from '../pick/pick.fixtures';
import { renderCards } from '../render/renderCard';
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

function explanationOf(finding: Finding | undefined, tracks: QuizTrack[]): string | undefined {
  if (!finding) {
    return undefined;
  }
  const [stored] = renderCards([{ finding, id: 'c1' }], {
    tracks,
    rng: createRng('writers'),
    anchors: [],
  });

  return stored?.reveal.explanation;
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

  it('the reveal names every writer it counts', () => {
    const context = contextOf([credited(1, ['Ann', 'Bo', 'Cy', 'Dee', 'Eli'])]);
    const [finding] = manyWriters(context);

    expect(explanationOf(finding, context.tracks)).toBe(
      'MusicBrainz lists 5 writers for "Song 1": Ann, Bo, Cy, Dee and Eli.',
    );
  });

  it('over 6 writers, the first 6 are named and the rest counted', () => {
    const six = ['A', 'B', 'C', 'D', 'E', 'F'];
    const context = contextOf([credited(1, six), credited(2, [...six, 'G']), credited(3, TWELVE)]);
    const [exact, seven] = manyWriters(context);
    const [team] = footballTeamWriters(context);

    expect(explanationOf(exact, context.tracks)).toBe(
      'MusicBrainz lists 6 writers for "Song 1": A, B, C, D, E and F.',
    );
    expect(explanationOf(seven, context.tracks)).toBe(
      'MusicBrainz lists 7 writers for "Song 2": A, B, C, D, E, F and 1 more.',
    );
    expect(explanationOf(team, context.tracks)).toBe(
      'MusicBrainz lists 12 writers for "Song 3": Writer 0, Writer 1, Writer 2, Writer 3, Writer 4, Writer 5 and 6 more; a team fields 11.',
    );
  });

  it('a card that names the writers never shares a quiz with their shared-writer card', () => {
    const context = contextOf([credited(1, TWELVE), credited(2, ['Writer 0'])]);
    const shared = sharedWriter(context)[0];
    const named = [...manyWriters(context), ...footballTeamWriters(context)];
    const loosest = RELAX_LEVELS.at(-1);

    expect(named.length).toBe(2);
    for (const finding of named) {
      expect(shared && loosest && fitsRules([finding], shared, loosest, PLAIN_MIX)).toBe(false);
      expect(shared && loosest && fitsRules([shared], finding, loosest, PLAIN_MIX)).toBe(false);
    }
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
