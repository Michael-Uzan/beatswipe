import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { CHECK_ID } from '../../consts/templates.consts';
import type { Finding } from '../../types/templates.types';
import { contextOf, quizTrack } from './checks.fixtures';
import { chorusTrack } from './chorus.fixtures';
import { fillBlank, sharedBlank, whichChorus } from './chorusChecks';

function singleOf(finding: Finding | undefined): { labels: string[]; correct: string | undefined } {
  if (finding?.answer.format !== CARD_FORMAT.single) {
    throw new Error('expected a single-choice finding');
  }
  const { options, correctId } = finding.answer;

  return {
    labels: options.map((option) => option.label),
    correct: options.find((option) => option.id === correctId)?.label,
  };
}

const FOUR = [
  chorusTrack(1, 'sunday'),
  chorusTrack(2, 'redDoor'),
  chorusTrack(3, 'gardenWall'),
  chorusTrack(4, 'manyWords'),
];

describe('whichChorus', () => {
  it('the single card names the owner of the shown chorus among other songs', () => {
    const findings = whichChorus(contextOf([...FOUR, quizTrack(5)]));
    const single = findings.find(
      (finding) => finding.answer.format === CARD_FORMAT.single && finding.trackNumbers[0] === 2,
    );
    const { labels, correct } = singleOf(single);

    expect(correct).toBe('"Song 2"');
    expect(labels).not.toContain('"Song 5"');
    expect(single?.slots.chorus).toBe(
      'Knocking on the red door / Waiting with my hands in the rain',
    );
  });

  it("a false swipe shows another track's chorus", () => {
    const falseSwipe = whichChorus(contextOf(FOUR)).find(
      (finding) => finding.answer.format === CARD_FORMAT.swipe && !finding.answer.truth,
    );

    expect(falseSwipe?.trackNumbers).toHaveLength(2);
    expect(falseSwipe?.slots.chorus).not.toBe('');
  });
});

describe('fillBlank', () => {
  it('a distractor that also appears in the line is never used', () => {
    const tracks = [
      chorusTrack(1, 'thunderRoad'),
      chorusTrack(2, 'thunderSea'),
      chorusTrack(3, 'redDoor'),
      chorusTrack(4, 'gardenWall'),
    ];
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      for (const finding of fillBlank(contextOf(tracks, seed))) {
        const { labels, correct } = singleOf(finding);
        const lineWords = (finding.slots.blanked ?? '').toLowerCase();
        const distractors = labels.filter((label) => label !== correct);

        expect(new Set(labels).size).toBe(4);
        expect(distractors.every((word) => !lineWords.includes(word))).toBe(true);
        expect(lineWords).toContain('___');
      }
    }
  });
});

describe('sharedBlank', () => {
  it('sharedBlank needs two or more choruses with the same word', () => {
    const shared = sharedBlank(
      contextOf([chorusTrack(1, 'thunderRoad'), chorusTrack(2, 'thunderSea'), ...FOUR.slice(1)]),
    );
    const lonely = sharedBlank(contextOf(FOUR));
    const { correct } = singleOf(shared[0]);

    expect(lonely).toEqual([]);
    expect(correct).toBe('thunder');
    expect(shared[0]?.trackNumbers.slice(0, 2)).toEqual([1, 2]);
    expect(shared[0]?.checkId).toBe(CHECK_ID.sharedBlank);
  });
});
