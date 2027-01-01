import { CARD_FORMAT, TOPIC } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { DYK_TIER } from '../consts/arrange.consts';
import { CHECK_ID, DIFFICULTY, FACT_KEY } from '../consts/templates.consts';
import { quizTrack } from '../templates/checks/checks.fixtures';
import type { DykCandidate } from '../types/arrange.types';
import type { Finding } from '../types/templates.types';
import { preparedGuess } from './guess.fixtures';
import {
  candidateNamesHidden,
  cardNamesHidden,
  findingNamesHidden,
  hiddenSongsOf,
} from './hideSongs';

const HIDDEN = [{ number: 7, title: 'Love Story' }];

function finding(overrides: Partial<Finding> = {}): Finding {
  const base: Finding = {
    checkId: CHECK_ID.longest,
    topic: TOPIC.songStats,
    trackNumbers: [1],
    trackIsrcs: ['ISRC1'],
    answer: { format: CARD_FORMAT.swipe, truth: false },
    slots: { track: '"Mine"', value: '3:51', topValue: '4:54' },
    difficulty: DIFFICULTY.obvious,
    anchorId: null,
    anchorWorld: null,
    usedFacts: [],
  };

  return { ...base, ...overrides };
}

function candidate(overrides: Partial<DykCandidate> = {}): DykCandidate {
  const base: DykCandidate = {
    text: 'It topped a chart.',
    sourceUrl: null,
    tier: DYK_TIER.wiki,
    touches: [],
    seenKey: 'key',
  };

  return { ...base, ...overrides };
}

describe('findingNamesHidden', () => {
  it('does not flag a card that has nothing to do with the hidden song', () => {
    expect(findingNamesHidden(finding(), HIDDEN)).toBe(false);
  });

  it('does not let a card about the hidden song through', () => {
    expect(findingNamesHidden(finding({ trackNumbers: [7] }), HIDDEN)).toBe(true);
  });

  it('does not let a reveal give away a fact of the hidden song', () => {
    const extraFacts = [{ trackNumber: 7, key: FACT_KEY.length }];

    expect(findingNamesHidden(finding({ extraFacts }), HIDDEN)).toBe(true);
  });

  it('does not let the false "longest" reveal name the hidden winner in its top value', () => {
    const slots = { track: '"Mine"', value: '3:51', topValue: '"Love Story" at 4:54' };

    expect(findingNamesHidden(finding({ slots }), HIDDEN)).toBe(true);
  });

  it('does not offer the hidden song as an option', () => {
    const answer = {
      format: CARD_FORMAT.single,
      options: [{ id: 'a', label: '"Love Story"' }],
      correctId: 'a',
    };

    expect(findingNamesHidden(finding({ answer }), HIDDEN)).toBe(true);
  });
});

describe('hiddenSongsOf', () => {
  it('does not forget the shorter name cards give a song', () => {
    const track = quizTrack(4, { title: "(I Can't Get No) Satisfaction - Remastered" });
    const hidden = hiddenSongsOf([preparedGuess(track, [track])]);

    expect(hidden.map(({ title }) => title)).toEqual([
      "(I Can't Get No) Satisfaction",
      'Satisfaction',
    ]);
  });
});

describe('cardNamesHidden', () => {
  it('does not let an explanation name the hidden song as the real original', () => {
    const track = quizTrack(1, { title: 'Fifteen', basedOn: ["Love Story (Taylor's Version)"] });
    const card = finding({
      checkId: CHECK_ID.basedOn,
      slots: { track: '"Fifteen"', original: '"Mine"' },
    });

    expect(findingNamesHidden(card, HIDDEN)).toBe(false);
    expect(cardNamesHidden(card, [track], HIDDEN)).toBe(true);
  });
});

describe('candidateNamesHidden', () => {
  it('does not flag an unrelated fact', () => {
    expect(candidateNamesHidden(candidate(), HIDDEN)).toBe(false);
  });

  it('does not show a fact that touches the hidden song', () => {
    const touches = [{ trackNumber: 7, key: FACT_KEY.year }];

    expect(candidateNamesHidden(candidate({ touches }), HIDDEN)).toBe(true);
  });

  it('does not show a sentence that names the hidden song', () => {
    const text = 'It was the follow-up to "Love Story".';

    expect(candidateNamesHidden(candidate({ text }), HIDDEN)).toBe(true);
  });
});
