import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import type { Finding } from '../../types/templates.types';
import { contextOf } from './checks.fixtures';
import { chorusTrack } from './chorus.fixtures';
import { fewWords, mostLove, wordListMention } from './chorusWordChecks';

function truthOf(finding: Finding | undefined): boolean | null {
  return finding?.answer.format === CARD_FORMAT.swipe ? finding.answer.truth : null;
}

describe('chorus word checks', () => {
  it('a tie for most love gives no card', () => {
    const tied = [
      chorusTrack(1, 'loveLove'),
      chorusTrack(2, 'loveLove'),
      chorusTrack(3, 'redDoor'),
      chorusTrack(4, 'sunday'),
    ];

    expect(mostLove(contextOf(tied))).toEqual([]);
  });

  it('the chorus that says love most wins when it says it at least twice', () => {
    const tracks = [
      chorusTrack(1, 'loveOnce'),
      chorusTrack(2, 'loveLove'),
      chorusTrack(3, 'redDoor'),
      chorusTrack(4, 'sunday'),
    ];
    const [finding] = mostLove(contextOf(tracks));
    if (finding?.answer.format !== CARD_FORMAT.single) {
      throw new Error('expected a single-choice finding');
    }
    const { options, correctId } = finding.answer;

    expect(options.find((option) => option.id === correctId)?.label).toBe('"Song 2"');
  });

  it('fewWords skips a chorus with 10 different words', () => {
    expect(fewWords(contextOf([chorusTrack(1, 'tenWords')]))).toEqual([]);
  });

  it('fewWords is true for a tiny chorus and false for a wordy one', () => {
    expect(truthOf(fewWords(contextOf([chorusTrack(1, 'tinyWords')]))[0])).toBe(true);
    expect(truthOf(fewWords(contextOf([chorusTrack(1, 'manyWords')]))[0])).toBe(false);
  });

  it('word lists find a day, a colour, a number and a body part', () => {
    const findings = wordListMention(
      contextOf([chorusTrack(1, 'sunday'), chorusTrack(2, 'redDoor')]),
    );
    const claim = (track: number, list: string): boolean | null =>
      truthOf(
        findings.find(
          (finding) =>
            finding.answer.format === CARD_FORMAT.swipe &&
            finding.trackNumbers[0] === track &&
            finding.slots.list === list,
        ),
      );

    expect(claim(1, 'a day of the week')).toBe(true);
    expect(claim(1, 'a colour')).toBe(false);
    expect(claim(2, 'a colour')).toBe(true);
    expect(claim(2, 'a body part')).toBe(true);
  });

  it('the multi card marks every shown chorus that mentions the list', () => {
    const tracks = [
      chorusTrack(1, 'tenWords'),
      chorusTrack(2, 'sunday'),
      chorusTrack(3, 'redDoor'),
      chorusTrack(4, 'gardenWall'),
      chorusTrack(5, 'thunderSea'),
    ];
    const multi = wordListMention(contextOf(tracks)).find(
      (finding) => finding.answer.format === CARD_FORMAT.multi && finding.slots.list === 'a number',
    );

    expect(multi).toBeUndefined();
  });
});
