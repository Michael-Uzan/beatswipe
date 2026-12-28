import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { BLANK, WORD_LIST } from '../../consts/lyrics.consts';
import type { Finding, QuizTrack } from '../../types/templates.types';
import { contextOf, quizTrack } from './checks.fixtures';
import { chorusTrack } from './chorus.fixtures';
import { chorusWords } from './chorus.utils';
import { wordListMention } from './chorusWordChecks';

const OWN_LABELS: Record<string, string> = {
  red: WORD_LIST.colors.label,
  hands: WORD_LIST.bodyParts.label,
};

const ALL_LABELS: string[] = Object.values(WORD_LIST).map((list) => list.label);

function truthOf(finding: Finding): boolean | null {
  return finding.answer.format === CARD_FORMAT.swipe ? finding.answer.truth : null;
}

function findingsFor(track: QuizTrack): Finding[] {
  return wordListMention(contextOf([track]));
}

describe('chorus word checks', () => {
  it('hides a listed word and asks its kind', () => {
    for (let seed = 0; seed < 20; seed++) {
      const findings = wordListMention(contextOf([chorusTrack(1, 'redDoor')], `s${seed}`));

      expect(findings.map((finding) => [finding.slots.word, truthOf(finding)]).sort()).toEqual([
        ['hands', false],
        ['hands', true],
        ['red', false],
        ['red', true],
      ]);
      for (const finding of findings) {
        const own = OWN_LABELS[finding.slots.word ?? ''];

        expect(ALL_LABELS).toContain(finding.slots.list);
        expect(finding.slots.list === own).toBe(truthOf(finding));
      }
    }
  });

  it('the hidden word never shows in the prompt', () => {
    const chorus = ['Hands, hands across the bay', 'HANDS upon the rail'];
    const findings = findingsFor(quizTrack(1, { chorus }));

    expect(findings).toHaveLength(2);
    for (const finding of findings) {
      const blanked = finding.slots.blanked ?? '';

      expect(chorusWords([blanked])).not.toContain('hands');
      expect(blanked.split(BLANK)).toHaveLength(4);
    }
  });

  it('a word from the title is never hidden', () => {
    const track = { ...chorusTrack(1, 'redDoor'), title: 'RED Door' };
    const words = findingsFor(track).map((finding) => finding.slots.word);

    expect(words).toEqual(['hands', 'hands']);
  });

  it('no listed word, no card', () => {
    expect(findingsFor(chorusTrack(1, 'gardenWall'))).toEqual([]);
  });

  it('"one" is not a number card', () => {
    const chorus = ["You're the one I waited for"];

    expect(findingsFor(quizTrack(1, { chorus }))).toEqual([]);
  });

  it('never a multi card', () => {
    const tracks = [
      chorusTrack(1, 'tenWords'),
      chorusTrack(2, 'sunday'),
      chorusTrack(3, 'redDoor'),
      chorusTrack(4, 'gardenWall'),
      chorusTrack(5, 'thunderSea'),
    ];
    const formats = wordListMention(contextOf(tracks)).map((finding) => finding.answer.format);

    expect(new Set(formats)).toEqual(new Set([CARD_FORMAT.swipe]));
  });
});
