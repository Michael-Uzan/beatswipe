import { CARD_FORMAT, TOPIC } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { CHECK_ID, DIFFICULTY } from '../../consts/templates.consts';
import { quizTrack } from '../../templates/checks/checks.fixtures';
import type { Finding } from '../../types/templates.types';
import { createRng } from '../../utils/random.utils';
import { blankHalfAlphabetClue } from './clue.blanks';

function blankOf(labels: string[]): Finding {
  const options = labels.map((label, index) => ({ id: `o${index}`, label }));

  return {
    checkId: CHECK_ID.fillBlank,
    topic: TOPIC.lyrics,
    trackNumbers: [1],
    trackIsrcs: ['ISRC1'],
    answer: { format: CARD_FORMAT.single, options, correctId: 'o0' },
    slots: {},
    difficulty: DIFFICULTY.obvious,
    anchorId: null,
    anchorWorld: null,
    usedFacts: [],
  };
}

describe('blankHalfAlphabetClue', () => {
  it('says nothing about the alphabet half of a word outside A to Z', () => {
    const payoff = blankOf(['אור', 'בית', 'river', 'stone']);
    const input = { payoff, tracks: [quizTrack(1)], rng: createRng('he'), currentYear: 2026 };

    expect(blankHalfAlphabetClue(input)).toBeNull();
  });
});
