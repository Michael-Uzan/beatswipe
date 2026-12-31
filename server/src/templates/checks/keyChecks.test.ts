import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { KEY_MODE } from '../../consts/enrich.consts';
import { clueFor } from '../../quiz/arrange/clues';
import type { KeyMode } from '../../types/enrich.types';
import type { Check, Finding, QuizTrack } from '../../types/templates.types';
import { contextOf, expectCorrectByData, quizTrack } from './checks.fixtures';
import { minorMajor, relativeKeys, sharedKey, tuningNote, whichKey } from './keyChecks';
import { cprTempo, dancefloorStops, djMix, houseTempo, runTempo } from './tempoChecks';

const TEMPO_CHECKS: Check[] = [runTempo, cprTempo, houseTempo, djMix, dancefloorStops];
const KEY_CHECKS: Check[] = [minorMajor, whichKey, sharedKey, relativeKeys, tuningNote];

function truthOf(finding: Finding | undefined): boolean | null {
  return finding?.answer.format === CARD_FORMAT.swipe ? finding.answer.truth : null;
}

function keyed(number: number, tonic: string, mode: KeyMode = KEY_MODE.major): QuizTrack {
  return quizTrack(number, { key: { tonic, mode } });
}

describe('key checks', () => {
  it('which-key distractors are all different from the real key', () => {
    const tracks = [keyed(1, 'A', KEY_MODE.minor), keyed(2, 'A', KEY_MODE.minor), keyed(3, 'E')];
    const single = whichKey(contextOf(tracks)).find((finding) => finding.trackNumbers[0] === 1);
    if (single?.answer.format !== CARD_FORMAT.single) {
      throw new Error('expected a single-choice finding');
    }
    const { options, correctId } = single.answer;
    const labels = options.map((option) => option.label);

    expect(new Set(labels).size).toBe(4);
    expect(options.find((option) => option.id === correctId)?.label).toBe('A minor');
    expect(labels.filter((label) => label === 'A minor')).toHaveLength(1);
  });

  it.each([
    ['mixed modes', [keyed(1, 'D'), keyed(2, 'G'), keyed(3, 'A#'), keyed(4, 'A#', KEY_MODE.minor)]],
    ['only major songs', [keyed(1, 'C'), keyed(2, 'D'), keyed(3, 'E'), keyed(4, 'F')]],
    [
      'only minor songs',
      [
        keyed(1, 'A', KEY_MODE.minor),
        keyed(2, 'B', KEY_MODE.minor),
        keyed(3, 'C#', KEY_MODE.minor),
      ],
    ],
    ['one shared key', [keyed(1, 'G'), keyed(2, 'G')]],
  ])('the mode clue on which-key always leaves two options: %s', (_name, tracks) => {
    for (let i = 0; i < 20; i += 1) {
      const context = contextOf(tracks, `s${i}`);
      const findings = whichKey(context);

      expect(findings).toHaveLength(tracks.length);
      for (const finding of findings) {
        const { answer } = finding;
        const labels =
          answer.format === CARD_FORMAT.single ? answer.options.map((option) => option.label) : [];

        expect(new Set(labels).size).toBe(4);
        expect(labels.filter((label) => label.endsWith(' major'))).toHaveLength(2);
        expect(labels.filter((label) => label.endsWith(' minor'))).toHaveLength(2);
        expect(clueFor(finding, tracks, context.rng, context.currentYear)?.rulesOut).toHaveLength(
          2,
        );
      }
    }
  });

  it('a track with bpm but no key gives tempo cards only', () => {
    const tracks = [quizTrack(1, { bpm: 110 }), quizTrack(2, { bpm: 170 })];
    const context = contextOf(tracks);

    expect(KEY_CHECKS.flatMap((check) => check(context))).toEqual([]);
    expect(TEMPO_CHECKS.flatMap((check) => check(context)).length).toBeGreaterThan(0);
  });

  it('minor or major is true for the real mode only', () => {
    const findings = minorMajor(contextOf([keyed(1, 'D', KEY_MODE.minor)]));
    const claim = (mode: string): Finding | undefined =>
      findings.find((finding) => finding.slots.mode === mode);

    expect(truthOf(claim(KEY_MODE.minor))).toBe(true);
    expect(truthOf(claim(KEY_MODE.major))).toBe(false);
  });

  it('minor or major multi marks exactly the songs in the asked mode', () => {
    const tracks = [
      keyed(1, 'C'),
      keyed(2, 'D', KEY_MODE.minor),
      keyed(3, 'E'),
      keyed(4, 'F', KEY_MODE.minor),
      keyed(5, 'G'),
      keyed(6, 'A', KEY_MODE.minor),
    ];
    const seen = new Set<string>();
    for (let seed = 0; seed < 30; seed += 1) {
      const multis = minorMajor(contextOf(tracks, `m${seed}`)).filter(
        (finding) => finding.answer.format === CARD_FORMAT.multi,
      );

      expect(new Set(multis.map((finding) => finding.slots.mode)).size).toBe(multis.length);
      for (const finding of multis) {
        const mode = finding.slots.mode ?? '';
        seen.add(mode);
        expectCorrectByData(finding, tracks, (track) => track.key?.mode === mode);
      }
    }

    expect([...seen].sort()).toEqual([KEY_MODE.major, KEY_MODE.minor].sort());
  });

  it('relatives are true for A minor and C major and false for a non-relative mixed pair', () => {
    const [relative] = relativeKeys(contextOf([keyed(1, 'A', KEY_MODE.minor), keyed(2, 'C')]));
    const [stranger] = relativeKeys(contextOf([keyed(1, 'B', KEY_MODE.minor), keyed(2, 'C')]));

    expect(truthOf(relative)).toBe(true);
    expect(truthOf(stranger)).toBe(false);
    expect(relativeKeys(contextOf([keyed(1, 'C'), keyed(2, 'C')]))).toEqual([]);
  });

  it('shared key multi picks the matching pair and wrong options in other distinct keys', () => {
    const tracks = [keyed(1, 'C'), keyed(2, 'C'), keyed(3, 'D'), keyed(4, 'E'), keyed(5, 'F')];
    const multi = sharedKey(contextOf(tracks)).find(
      (finding) => finding.answer.format === CARD_FORMAT.multi,
    );
    if (multi?.answer.format !== CARD_FORMAT.multi) {
      throw new Error('expected a multi finding');
    }
    const { options, correctIds } = multi.answer;
    const correctLabels = options
      .filter((option) => correctIds.includes(option.id))
      .map((option) => option.label);

    expect(options).toHaveLength(4);
    expect(correctLabels.sort()).toEqual(['"Song 1"', '"Song 2"']);
  });

  it('shared key swipe is false for different keys', () => {
    const [different] = sharedKey(contextOf([keyed(1, 'C'), keyed(2, 'D')]));

    expect(truthOf(different)).toBe(false);
  });

  it('tuning note is true only for songs in A', () => {
    const findings = tuningNote(contextOf([keyed(1, 'A', KEY_MODE.minor), keyed(2, 'G')]));

    expect(findings.map((finding) => [finding.trackNumbers[0], truthOf(finding)])).toEqual([
      [1, true],
      [2, false],
    ]);
  });
});
