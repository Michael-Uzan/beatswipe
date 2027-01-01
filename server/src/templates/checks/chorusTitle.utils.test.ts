import { describe, expect, it } from 'vitest';

import { quizTrack } from './checks.fixtures';
import { titlesSungIn } from './chorusTitle.utils';

function sings(title: string, chorus: string[], label = `"${title}"`): boolean {
  const track = { ...quizTrack(1, { title, label }), chorus };

  return titlesSungIn([track]).get(track)?.has(track) ?? false;
}

describe('titlesSungIn', () => {
  it.each([
    ['a misspelled title', 'Chapati', ['Chapti', 'Chapti']],
    ['a title inside a longer line', 'Red Door', ['Knocking on the red door again']],
    ['a title split over two lines', 'Paper Lantern', ['Carry the paper', 'lantern home']],
    ['a title written as one word', 'Moon Light River', ['Down the moonlight river']],
    ['a one word title written as two', 'Fortnight', ['Every fort night we dance']],
    ['a short title sung exactly', 'Mine', ['Say that you are mine, tonight']],
    ['other case, accents and apostrophes', "Don't Forgét", ['DONT FORGET me now']],
    ['& sung as "and"', 'You & Me', ['Only you and me']],
    ['a title without its bracket part', 'Silver Train (Live)', ['Silver train is coming']],
  ])('does not miss %s', (_name, title, chorus) => {
    expect(sings(title, chorus)).toBe(true);
  });

  it('does not miss a shorter title that only the label shows', () => {
    expect(sings('(Carry Me to) Meadowland', ['Meadowland, oh'], '"Meadowland"')).toBe(true);
  });

  it('does not miss a label that carries its artist because two songs share it', () => {
    const label = '"Meadowland" (June Aldana)';

    expect(sings('(Carry Me to) Meadowland', ['Meadowland, oh'], label)).toBe(true);
  });

  it.each([
    ['a word one letter away from a short title', 'Mine', ['Time on the line, fine']],
    ['a word close to a five letter title', 'Style', ['Stale bread and a stile']],
    ['the letters of a short title across two words', 'Mean', ['Give me an hour']],
    ['a short title inside a longer word', 'Mine', ['Down in the mines']],
    ['only part of the title', 'Static Summer', ['Summer hiding in the noise']],
    ['a title with no letters', '???', ['What now???']],
  ])('does not flag %s', (_name, title, chorus) => {
    expect(sings(title, chorus)).toBe(false);
  });
});
