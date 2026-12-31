import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';
import type { CardAnswer } from '../../types/templates.types';
import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import { DYK_TIER } from '../../consts/arrange.consts';
import { factsOf } from '../../templates/factsOf';
import { quizTrack } from '../../templates/checks/checks.fixtures';
import { swipeAnswer } from '../../templates/checks/checks.utils';
import { createRng } from '../../utils/random.utils';
import { clueFor } from './clues';
import { findingOf, singleOf } from './clues.fixtures';

const RNG = createRng('clue');
const YEAR = 2026;
const KEY_MINOR = { tonic: 'A', mode: 'minor' } as const;

describe('clueFor', () => {
  it('the key clue rules out the other mode', () => {
    const song = quizTrack(1, { title: 'Fear of the Dark', key: KEY_MINOR });
    const labels = ['A minor', 'C major', 'E minor', 'G major'];
    const payoff = findingOf(CHECK_ID.whichKey, [song], singleOf(labels, 'A minor'));
    const clue = clueFor(payoff, [song], RNG, YEAR);

    expect(clue?.rulesOut).toEqual(['b', 'd']);
    expect(clue?.text).toContain(song.label);
    expect(clue?.text).toContain('minor');
    expect(clue?.tier).toBe(DYK_TIER.clue);
    expect(clue?.touches).toEqual(factsOf(payoff));
  });

  it('a title year that is not the release year gives the misleading-title clue on swipe', () => {
    const song = quizTrack(1, { title: "Prowler '88", year: 1975 });
    const clue = clueFor(
      findingOf(CHECK_ID.generation, [song], swipeAnswer(true)),
      [song],
      RNG,
      YEAR,
    );

    expect(clue?.text).toContain('1988');
    expect(clue?.rulesOut).toEqual([]);
  });

  it('a generation single never gets the title-year clue, only the decade clue', () => {
    const song = quizTrack(1, { title: "Prowler '88", year: 1975 });
    const mate = quizTrack(2, { title: 'Mate', year: 1972 });
    const labels = ['Gen X', 'Millennial', 'Gen Z', 'Gen Alpha'];
    const payoff = findingOf(CHECK_ID.generation, [song], singleOf(labels, 'Gen X'));

    expect(clueFor(payoff, [song], RNG, YEAR)).toBeNull();

    const clue = clueFor(payoff, [song, mate], RNG, YEAR);

    expect(clue?.text).not.toContain('1988');
    expect(clue?.text).toContain(mate.label);
    expect(clue?.rulesOut).toEqual(['b', 'c']);
    expect(clue?.touches).toContainEqual({ trackNumber: 2, key: FACT_KEY.year });
  });

  it('the first-letter clue compares letters case-insensitively', () => {
    const song = quizTrack(1, { title: 'Hallowed' });
    const payoff = findingOf(
      CHECK_ID.fillBlank,
      [song],
      singleOf(['home', 'Hope', 'door', 'road'], 'home'),
    );

    expect(clueFor(payoff, [song], RNG, YEAR)?.rulesOut).toEqual(['c', 'd']);
  });

  it('the blank clue never contains the blank word', () => {
    const song = quizTrack(1, { title: 'Wasted Years', chorus: ['those wasted years'] });
    const payoff = findingOf(
      CHECK_ID.fillBlank,
      [song],
      singleOf(['years', 'tears', 'fears', 'wasted'], 'years'),
    );
    const clue = clueFor(payoff, [song], RNG, YEAR);

    expect(clue?.rulesOut).toEqual(['b', 'c']);
    expect(clue?.text.replace(song.label, '').toLowerCase()).not.toContain('years');
  });

  it('a blank word outside the title gives the first-letter clue', () => {
    const song = quizTrack(1, { title: 'Hallowed', chorus: ['take me home'] });
    const payoff = findingOf(
      CHECK_ID.fillBlank,
      [song],
      singleOf(['home', 'hope', 'door', 'road'], 'home'),
    );
    const clue = clueFor(payoff, [song], RNG, YEAR);

    expect(clue?.text).toContain("'H'");
    expect(clue?.rulesOut).toEqual(['c', 'd']);
  });

  it('a first-letter clue that leaves one option falls back to the half-alphabet clue', () => {
    const song = quizTrack(1, { title: 'Hallowed' });
    const payoff = findingOf(
      CHECK_ID.fillBlank,
      [song],
      singleOf(['home', 'door', 'dawn', 'road'], 'home'),
    );

    const clue = clueFor(payoff, [song], RNG, YEAR);

    expect(clue?.text).not.toContain("'H'");
    expect(clue?.rulesOut).toEqual(['d']);
  });

  it('a clue that names the correct option is dropped', () => {
    const song = quizTrack(1, { title: 'Hallowed', key: KEY_MINOR });
    const payoff = findingOf(
      CHECK_ID.whichKey,
      [song],
      singleOf(['minor', 'major', 'dorian', 'lydian'], 'minor'),
    );

    expect(clueFor(payoff, [song], RNG, YEAR)).toBeNull();
  });

  it('the decade clue rules out a later song for oldest', () => {
    const old = quizTrack(1, { title: 'Old', year: 1975 });
    const late = quizTrack(2, { title: 'Late', year: 1995 });
    const extra = quizTrack(3, { title: 'Extra', year: 1999 });
    const third = quizTrack(4, { title: 'Third', year: 1980 });
    const payoff = findingOf(
      CHECK_ID.oldest,
      [old, late, third],
      singleOf([old.label, late.label, third.label], old.label),
    );
    const clue = clueFor(payoff, [old, late, third, extra], RNG, YEAR);

    expect(clue?.rulesOut).toEqual(['b']);
    expect(clue?.text).toContain(late.label);
    expect(clue?.text).toContain(extra.label);
  });

  it('swipe payoffs get no key clue, no blank-letter or decade clue', () => {
    const song = quizTrack(1, { title: 'Hallowed', year: 1975, key: KEY_MINOR });

    expect(
      clueFor(findingOf(CHECK_ID.minorMajor, [song], swipeAnswer(true)), [song], RNG, YEAR),
    ).toBeNull();
    expect(
      clueFor(
        findingOf(CHECK_ID.decadeSong, [song], swipeAnswer(true)),
        [song, quizTrack(2, { year: 1971 })],
        RNG,
        YEAR,
      ),
    ).toBeNull();
  });

  it('a swipe payoff gets a misleading-title clue with nothing ruled out', () => {
    const song = quizTrack(1, { title: "Prowler '88", year: 1981 });
    const clue = clueFor(
      findingOf(CHECK_ID.decadeSong, [song], swipeAnswer(false)),
      [song],
      RNG,
      YEAR,
    );

    expect(clue?.rulesOut).toEqual([]);
    expect(clue?.text).toContain('1988');
  });

  it('a swipe sameAlbum payoff gets the sibling clue', () => {
    const first = quizTrack(1, { album: 'LP', artist: 'Band' });
    const second = quizTrack(2, { album: 'LP', artist: 'Band' });
    const payoff = findingOf(CHECK_ID.sameAlbum, [first, second], swipeAnswer(true));

    expect(clueFor(payoff, [first, second], RNG, YEAR)?.text).toContain('sibling');
  });

  it('checks without a clue family give null', () => {
    const song = quizTrack(1);
    const answer = singleOf(['x', 'y', 'z', 'w'], 'x');

    expect(clueFor(findingOf(CHECK_ID.artistMost, [song], answer), [song], RNG, YEAR)).toBeNull();
    expect(clueFor(findingOf(CHECK_ID.longest, [song], answer), [song], RNG, YEAR)).toBeNull();
    expect(FACT_KEY.year).toBeDefined();
  });

  it('a blank whose distractors all start with other letters still gets a clue that leaves two standing', () => {
    const song = quizTrack(1, { title: 'Love Story' });
    const labels = ['boats', 'sunday', 'hold', 'door'];
    const payoff = findingOf(CHECK_ID.fillBlank, [song], singleOf(labels, 'boats'));
    const clue = clueFor(payoff, [song], RNG, YEAR);

    expect(clue?.rulesOut).toEqual(['b']);
    expect(clue?.text).not.toContain('boats');
    expect(clue?.text).toContain(song.label);
  });

  it('the shared-key clue rules out songs in the other mode', () => {
    const songs = [
      quizTrack(1, { title: 'One', key: { tonic: 'A', mode: 'minor' } }),
      quizTrack(2, { title: 'Two', key: { tonic: 'A', mode: 'minor' } }),
      quizTrack(3, { title: 'Three', key: { tonic: 'C', mode: 'major' } }),
      quizTrack(4, { title: 'Four', key: { tonic: 'E', mode: 'minor' } }),
    ];
    const labels = songs.map((song) => song.label);
    const options = singleOf(labels, '');
    const answer: CardAnswer = {
      format: CARD_FORMAT.multi,
      options: options.format === CARD_FORMAT.single ? options.options : [],
      correctIds: ['a', 'b'],
    };
    const payoff = findingOf(CHECK_ID.sharedKey, songs, answer);
    const clue = clueFor(payoff, songs, RNG, YEAR);

    expect(clue?.rulesOut).toEqual(['c']);
    expect(clue?.text).toContain('minor key');
    expect(clue?.text).not.toContain('One');
  });

  it.each([CHECK_ID.minorMajor, CHECK_ID.decadeSong, CHECK_ID.runTempo])(
    'no clue decides an option of a %s multi',
    (checkId) => {
      const songs = [1, 2, 3, 4].map((number) =>
        quizTrack(number, { title: `Prowler '88 ${number}`, year: 1975, key: KEY_MINOR }),
      );
      const answer: CardAnswer = {
        format: CARD_FORMAT.multi,
        options: songs.map((song, index) => ({ id: `${index}`, label: song.label })),
        correctIds: ['0', '1'],
      };

      expect(clueFor(findingOf(checkId, songs, answer), songs, RNG, YEAR)).toBeNull();
    },
  );

  const titleClueOf = (
    title: string,
    year: number | null,
    label = '"Short"',
  ): string | undefined => {
    const song = quizTrack(1, { title, year, label });
    const payoff = findingOf(CHECK_ID.decadeSong, [song], swipeAnswer(true));

    return clueFor(payoff, [song], RNG, YEAR)?.text;
  };

  it.each([
    ['With Or Without You (Remastered 2007)', '2007'],
    ['With Or Without You (2009 Remaster)', '2009'],
  ])('a remaster year is not called a wrong release year: %s', (title, year) => {
    expect(titleClueOf(title, 1987, '"With Or Without You"')).toBe(
      `The version of "With Or Without You" here is a ${year} remaster. The song itself is older.`,
    );
  });

  it('a remaster title with a year before the release is not called a remaster of that year', () => {
    const text = titleClueOf("Summer '69 (Remastered)", 1984);

    expect(text).not.toContain('The version of');
    expect(text).toContain(`"Summer '69 (Remastered)"`);
    expect(text).toContain('1969');
  });

  it.each([
    ["Summer '69 (Remastered 2007)", 1984, '2007'],
    ['1999 - 2019 Remaster', 1982, '2019'],
    ['Song - Remastered 2011', 1975, '2011'],
    ['Song (2011 Digital Remaster)', 1975, '2011'],
  ])('the remaster year is the one next to the word remaster: %s', (title, year, remaster) => {
    expect(titleClueOf(title, year)).toBe(
      `The version of "Short" here is a ${remaster} remaster. The song itself is older.`,
    );
  });

  it.each([
    ['1999 (Remastered)', 1982, '1999'],
    ['Song (Live 1999) [Remastered]', 1977, '1999'],
    ['Song (Remastered 1990)', 1995, '1990'],
  ])('a year outside the remaster part is never called a remaster: %s', (title, year, shown) => {
    const text = titleClueOf(title, year);

    expect(text).not.toContain('The version of');
    expect(text).toContain(`"${title}"`);
    expect(text).toContain(shown);
  });

  it('the title-year clue quotes the full title, not a short label without the year', () => {
    expect(titleClueOf("Summer '88 (Live)", 1995, '"Summer"')).toContain(`"Summer '88 (Live)"`);
  });

  it.each(['"Heroes 1999"', '"Heroes" (Live 1999)', 'Live 1999 at “The Club”'])(
    'a title with its own quote marks is not double quoted: %s',
    (title) => {
      const text = titleClueOf(title, 1977);

      expect(text).toContain('1999');
      expect(text).not.toMatch(/["“”]{2}/);
      expect(text?.match(/["“”]/g)).toHaveLength(2);
    },
  );

  it('a song with an unknown year gets no remaster or title-year clue', () => {
    expect(titleClueOf('Gone (Remastered 2007)', null)).toBeUndefined();
    expect(titleClueOf("Summer '88", null)).toBeUndefined();
  });
});
