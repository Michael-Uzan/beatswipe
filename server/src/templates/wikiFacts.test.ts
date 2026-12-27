import { describe, expect, it } from 'vitest';

import { wikiFacts } from './wikiFacts';

// Invented text: tests never depend on real articles.
describe('wikiFacts', () => {
  it('skips the opening "X is a song by Y" sentence even when it has a hook word', () => {
    const extract = '"Lantern" is the first single by an invented band. It sold a million copies.';

    expect(wikiFacts(extract)).toEqual(['It sold a million copies.']);
  });

  it('keeps only sentences with a hook, strongest first', () => {
    const extract =
      'Intro sentence here. The band recorded it in a barn. It won a Grammy award and became the first No. 1 hit for the band. It sold a million copies.';

    expect(wikiFacts(extract)).toEqual([
      'It won a Grammy award and became the first No. 1 hit for the band.',
      'It sold a million copies.',
    ]);
  });

  it('does not cut a sentence at "No. 1" or "Dr."', () => {
    const extract = 'Intro. It reached No. 1 after Dr. Example played it on the radio every day.';

    expect(wikiFacts(extract)).toEqual([
      'It reached No. 1 after Dr. Example played it on the radio every day.',
    ]);
  });

  it('drops sentences too long for a card', () => {
    const extract = `Intro. It was the first ${'very '.repeat(60)}long sentence.`;

    expect(wikiFacts(extract)).toEqual([]);
  });

  it('does not cut a sentence at a name initial ("R. Example")', () => {
    const extract =
      'Intro. It was the first No. 1 by an invented duo since a hit by R. Example in 1998.';

    expect(wikiFacts(extract)).toEqual([
      'It was the first No. 1 by an invented duo since a hit by R. Example in 1998.',
    ]);
  });

  it('skips sentences that lean on one we do not show ("also", "However")', () => {
    const extract =
      'Intro. The song also reached No. 1 in ten countries. However, it was the first song banned twice. It sold a million copies.';

    expect(wikiFacts(extract)).toEqual(['It sold a million copies.']);
  });

  it('a record label is not a record ("Invented Records" is no hook)', () => {
    const extract =
      'Intro. It was released as a single by Invented Records. It broke the record for plays.';

    expect(wikiFacts(extract)).toEqual(['It broke the record for plays.']);
  });
});
