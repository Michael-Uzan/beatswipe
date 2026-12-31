import { describe, expect, it } from 'vitest';

import { CHECK_ID } from '../../consts/templates.consts';
import { contextOf, quizTrack } from '../../templates/checks/checks.fixtures';
import { swipeAnswer } from '../../templates/checks/checks.utils';
import { decadeSong } from '../../templates/checks/releaseOrderChecks';
import { generation } from '../../templates/checks/releaseAgeChecks';
import type { CheckId, Finding } from '../../types/templates.types';
import { createRng } from '../../utils/random.utils';
import { clueFor } from './clues';
import { findingOf } from './clues.fixtures';

const RNG = createRng('title-year');
const YEAR = 2026;

function remastered(remaster: number, year = 1975): ReturnType<typeof quizTrack> {
  return quizTrack(1, { title: `Song - Remastered ${remaster}`, year });
}

function clueText(finding: Finding, song: ReturnType<typeof quizTrack>): string | undefined {
  return clueFor(finding, [song], RNG, YEAR)?.text;
}

function cardClue(checkId: CheckId, remaster: number): string | undefined {
  const song = remastered(remaster);

  return clueText(findingOf(checkId, [song], swipeAnswer(true)), song);
}

describe('remaster clue', () => {
  it.each([2001, 2005, 2006])(
    'a %i remaster is not told when it already makes the song old enough to drink',
    (remaster) => {
      expect(cardClue(CHECK_ID.ageAnchorLegal, remaster)).toBeUndefined();
    },
  );

  it('a recent remaster still leaves the drinking-age card open', () => {
    expect(cardClue(CHECK_ID.ageAnchorLegal, 2011)).toContain('2011 remaster');
  });

  function decadeClue(remaster: number, decade: string, year: number): string | undefined {
    const song = remastered(remaster, year);
    const claim = decadeSong(contextOf([song])).find((found) => found.slots.decade === decade);

    return clueText(claim as Finding, song);
  }

  it.each([
    [2010, '2010s', 2005],
    [2000, '2000s', 1995],
    [1990, '90s', 1984],
  ])('a %i remaster is not told on a %s claim', (remaster, decade, year) => {
    expect(decadeClue(remaster, decade, year)).toBeUndefined();
  });

  it.each([
    [2011, '2000s', 2005],
    [1996, '90s', 1984],
  ])('a %i remaster inside the %s claim leaves it open', (remaster, decade, year) => {
    expect(decadeClue(remaster, decade, year)).toContain(`${remaster} remaster`);
  });

  it('a generation born from the remaster year on gets no remaster clue', () => {
    const song = remastered(1997, 1975);
    const claims = generation(contextOf([quizTrack(1, { title: song.title, year: 1975 })])).filter(
      (found) => found.answer.format === 'swipe',
    );
    const byName = (name: string): Finding =>
      claims.find((found) => found.slots.generation === name) as Finding;

    expect(clueText(byName('Gen Z'), song)).toBeUndefined();
    expect(clueText(byName('Millennial'), song)).toContain('1997 remaster');
  });

  it.each([CHECK_ID.oldest, CHECK_ID.newest, CHECK_ID.tenYearsLater])(
    'a remaster year alone never decides %s, so the clue stays',
    (checkId) => {
      expect(cardClue(checkId, 2001)).toContain('2001 remaster');
    },
  );
});

describe('plain title-year clue', () => {
  it('only rules out one year, so a drinking-age card stays open', () => {
    const song = quizTrack(1, { title: "Summer '69", year: 1984 });
    const finding = findingOf(CHECK_ID.ageAnchorLegal, [song], swipeAnswer(true));

    expect(clueText(finding, song)).toMatch(/isn't from 1969|not released in 1969/);
  });

  it('a decided remaster does not fall back to naming the title year as wrong', () => {
    expect(cardClue(CHECK_ID.ageAnchorLegal, 2001)).toBeUndefined();
  });
});
