import { REVEAL_NOTE } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { quizTrack } from '../templates/checks/checks.fixtures';
import type { ArrangedItem } from '../types/arrange.types';
import type { PreparedGuess, SongFacts } from '../types/guess.types';
import { createRng } from '../utils/random.utils';
import { preparedGuess } from './guess.fixtures';
import { placeGuessCards } from './placeGuessCards';

const SEEDS = Array.from({ length: 200 }, (_, index) => `place-${index}`);
const TRACKS = [quizTrack(1, { title: 'Paper Boats' }), quizTrack(2, { title: 'Glass Harbour' })];
const GUESSES = TRACKS.map((track) => preparedGuess(track, TRACKS));
const THREE_TRACKS = [...TRACKS, quizTrack(3, { title: 'Copper Moon' })];
const THREE = THREE_TRACKS.map((track) => preparedGuess(track, THREE_TRACKS));

function normalItems(count: number): ArrangedItem[] {
  const [template] = GUESSES as [PreparedGuess];

  return Array.from({ length: count }, (_, index) => ({
    stored: { ...template.stored, fingerprint: `normal-${index}` },
    facts: [],
    finding: null,
    chosen: null,
  }));
}

function placed(count: number, guesses: PreparedGuess[], seed: string): string[] {
  const items = placeGuessCards(normalItems(count), guesses, createRng(seed));

  return items.map(({ stored }) => stored.fingerprint);
}

// The first guess card's reveal song, after placing it next to a guess for `otherTitle`.
function songBeside(otherTitle: string, facts: Partial<SongFacts>): SongFacts | null | undefined {
  const tracks = [quizTrack(1, { title: 'Paper Boats' }), quizTrack(2, { title: otherTitle })];
  const [first, second] = tracks.map((track) => preparedGuess(track, tracks)) as [
    PreparedGuess,
    PreparedGuess,
  ];
  const song = { ...(first.stored.reveal.song as SongFacts), ...facts };
  const reveal = { ...first.stored.reveal, song };
  const guess = { ...first, stored: { ...first.stored, reveal } };
  const items = placeGuessCards([], [guess, second], createRng('song'));

  return items[0]?.stored.reveal.song;
}

function guessSpots(fingerprints: string[]): number[] {
  return fingerprints.flatMap((one, index) => (one.startsWith('normal') ? [] : [index]));
}

describe('placeGuessCards', () => {
  it('does not bunch two guess cards: one early, one late, never side by side', () => {
    const broken = SEEDS.filter((seed) => {
      const [first = -1, second = -1, ...more] = guessSpots(placed(8, GUESSES, seed));
      const spread = first >= 0 && first <= 4 && second >= 5 && second <= 8;

      return more.length > 0 || !spread || second - first < 2;
    });

    expect(broken).toEqual([]);
  });

  it('does not bunch three guess cards: one in each third, never side by side', () => {
    const broken = SEEDS.filter((seed) => {
      const spots = guessSpots(placed(7, THREE, seed));
      const thirds = spots.map((spot) => Math.floor(spot / 3));
      const touching = spots.some((spot, index) => spot - (spots[index - 1] ?? -2) < 2);

      return thirds.join() !== '0,1,2' || touching;
    });

    expect(broken).toEqual([]);
  });

  it.each([0, 1, 2, 3])('does not lose one of three with only %i normal cards', (count) => {
    for (const seed of SEEDS) {
      const cards = placed(count, THREE, seed);

      expect(new Set(cards).size).toBe(count + 3);
      if (count > 0) {
        expect(cards.at(-1)).toBe(`normal-${count - 1}`);
      }
    }
  });

  it('does not move the last normal card or reorder the others', () => {
    const expected = normalItems(8).map(({ stored }) => stored.fingerprint);

    for (const seed of SEEDS) {
      const cards = placed(8, GUESSES, seed);

      expect(cards.at(-1)).toBe('normal-7');
      expect(cards.filter((one) => one.startsWith('normal'))).toEqual(expected);
    }
  });

  it('does not end the quiz on a single guess card', () => {
    const spots = SEEDS.map((seed) => guessSpots(placed(9, GUESSES.slice(0, 1), seed)));

    expect(spots.every((found) => found.length === 1 && (found[0] ?? 9) < 9)).toBe(true);
    expect(new Set(spots.map((found) => found[0])).size).toBe(9);
  });

  it.each([0, 1, 2])('does not crash or lose a card with only %i normal cards', (count) => {
    for (const seed of SEEDS) {
      const cards = placed(count, GUESSES, seed);

      expect(cards).toHaveLength(count + 2);
      if (count > 0) {
        expect(cards.at(-1)).toBe(`normal-${count - 1}`);
      }
    }
  });

  it('does not draw from the rng when there is nothing to place', () => {
    const rng = createRng('idle');
    placeGuessCards(normalItems(10), [], rng);

    expect(rng.next()).toBe(createRng('idle').next());
  });

  it('does not let one guess card name the other in its story', () => {
    const [first, second] = GUESSES as [PreparedGuess, PreparedGuess];
    const didYouKnow = {
      text: 'It followed "Glass Harbour".',
      sourceUrl: null,
      kind: REVEAL_NOTE.fact,
    };
    const reveal = { ...first.stored.reveal, didYouKnow };
    const telling = { ...first, stored: { ...first.stored, reveal } };
    const items = placeGuessCards([], [telling, second], createRng('tell'));

    expect(items.map(({ stored }) => stored.reveal.didYouKnow)).toEqual([null, null]);
    expect(placeGuessCards([], [telling], createRng('tell'))[0]?.stored.reveal).toEqual(reveal);
  });
});

describe('placeGuessCards: the other song on a reveal', () => {
  it.each([
    ['a title track album', 'Fearless', 'Fearless'],
    ['a deluxe title track album', 'Fearless', 'Fearless (Deluxe)'],
  ])('does not name the other guess song as %s', (_name, otherTitle, album) => {
    expect(songBeside(otherTitle, { album })?.album).toBeNull();
  });

  it.each([
    ['in one line', ['We wrote a love story here']],
    ['over two lines', ['We wrote a love', 'story on the wall']],
  ])('does not sing the other guess title %s', (_name, chorus) => {
    expect(songBeside('Love Story', { chorus })?.chorus).toBeNull();
  });

  it('does not strip an album or chorus that is about something else', () => {
    const facts = { album: 'Fearless Nights', chorus: ['A fearless heart', 'on the shore'] };

    expect(songBeside('Fearless', facts)).toMatchObject(facts);
  });
});
