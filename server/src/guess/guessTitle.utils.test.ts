import { describe, expect, it } from 'vitest';

import { acceptedTitles, displayTitle, isGuessable } from './guessTitle.utils';

describe('displayTitle', () => {
  it('does not ask the player to type the edit name in brackets', () => {
    expect(displayTitle('Umbrella (Radio Edit)')).toBe('Umbrella');
  });

  it('does not keep a remaster suffix after the dash', () => {
    expect(displayTitle('Hurt - Remastered 2011')).toBe('Hurt');
  });

  it('does not keep the featured credit', () => {
    expect(displayTitle('Crazy In Love (feat. JAY-Z)')).toBe('Crazy In Love');
  });

  it('does not drop brackets that start the title', () => {
    expect(displayTitle("(I Can't Get No) Satisfaction")).toBe("(I Can't Get No) Satisfaction");
  });

  it('does not show the quotes a title carries itself', () => {
    expect(displayTitle('"Heroes"')).toBe('Heroes');
    expect(displayTitle('"Heroes" - 2017 Remaster')).toBe('Heroes');
  });

  it('does not leave half a bracket when the dash is inside it', () => {
    expect(displayTitle('Hurt (Live - 2011)')).toBe('Hurt');
  });
});

describe('acceptedTitles', () => {
  it('does not lose the full title when brackets were cut', () => {
    expect(acceptedTitles('Everything I Do (I Do It for You)')).toEqual([
      'Everything I Do',
      'Everything I Do (I Do It for You)',
    ]);
  });

  it('does not list the same title twice', () => {
    expect(acceptedTitles('"Heroes"')).toEqual(['Heroes']);
  });
});

describe('isGuessable', () => {
  it('does not ask for a title too short to type', () => {
    expect(isGuessable('Up')).toBe(false);
  });

  it('does not count the cut suffix towards the length', () => {
    expect(isGuessable('Up (Radio Edit)')).toBe(false);
  });

  it('does not ask an English keyboard for a non-Latin title', () => {
    expect(isGuessable('שיר')).toBe(false);
  });

  it('does not reject a title made of digits', () => {
    expect(isGuessable('1979')).toBe(true);
  });

  it('does not reject accented Latin letters', () => {
    expect(isGuessable('Déjà Vu')).toBe(true);
  });
});
