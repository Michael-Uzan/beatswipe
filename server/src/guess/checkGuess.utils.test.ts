import { describe, expect, it } from 'vitest';

import { isCorrectGuess } from './checkGuess.utils';
import { acceptedTitles } from './guessTitle.utils';

function check(guess: string, title: string, otherTitles: string[] = []): boolean {
  return isCorrectGuess(guess, acceptedTitles(title), otherTitles);
}

describe('isCorrectGuess', () => {
  it('does not fail a missing or swapped letter', () => {
    expect(check('zombe', 'Zombie')).toBe(true);
    expect(check('zmobie', 'Zombie')).toBe(true);
  });

  it('does not forgive two typos in a short title', () => {
    expect(check('zmbe', 'Zombie')).toBe(false);
  });

  it('forgives two typos, not three, in a long title', () => {
    expect(check('umbrela', 'Umbrella')).toBe(true);
    expect(check('umbrla', 'Umbrella')).toBe(true);
    expect(check('umbra', 'Umbrella')).toBe(false);
  });

  it('does not fail case, punctuation or missing spaces', () => {
    expect(check('IN THE END!', 'In the End')).toBe(true);
    expect(check('intheend', 'In the End')).toBe(true);
  });

  it('does not require accents', () => {
    expect(check('beyonce', 'Beyoncé')).toBe(true);
  });

  it('does not treat & and "and" as different', () => {
    expect(check('you and me', 'You & Me')).toBe(true);
  });

  it('does not forgive a typo in a three letter title', () => {
    expect(check('run', 'Sun')).toBe(false);
  });

  it('does not accept another song of the playlist as a typo', () => {
    expect(check('lovers', 'Lover', ['Lovers'])).toBe(false);
  });

  it('does not reject the exact title because another song shares it', () => {
    expect(check('lover', 'Lover', ['Lover'])).toBe(true);
  });

  it('does not reject the title with or without its bracket part', () => {
    const title = 'Everything I Do (I Do It for You)';

    expect(check('everything i do', title)).toBe(true);
    expect(check('everything i do i do it for you', title)).toBe(true);
  });

  it('does not accept a guess with no letters', () => {
    expect(check('!!!', 'Zombie')).toBe(false);
    expect(check('!!!', '???')).toBe(false);
  });
});
