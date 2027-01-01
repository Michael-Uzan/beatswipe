import type { ArrangedItem } from '../types/arrange.types';
import type { HiddenSong, PreparedGuess, SongFacts } from '../types/guess.types';
import type { Rng, StoredCard } from '../types/templates.types';
import { displayTitle } from './guessTitle.utils';
import { hiddenSongsOf, textNamesHidden } from './hideSongs';

// One in each equal part of the quiz, apart when there is room. The last normal card keeps the end.
function guessSpots(count: number, openSpots: number, rng: Rng): number[] {
  const spots = Array.from({ length: openSpots }, (_, index) => index);
  const chosen: number[] = [];
  for (let part = 0; part < count; part++) {
    const from = Math.ceil((part * openSpots) / count);
    const to = Math.ceil(((part + 1) * openSpots) / count);
    const inPart = spots.slice(from, to);
    const previous = chosen.at(-1);
    const apart = inPart.filter((spot) => previous === undefined || spot > previous + 1);
    chosen.push(rng.pick(apart.length > 0 ? apart : inPart));
  }

  return chosen;
}

// An album is a bare name; quoting it lets a one word title track match.
function albumNamesHidden(album: string, hidden: HiddenSong[]): boolean {
  return textNamesHidden([`"${displayTitle(album)}"`], hidden);
}

function withoutNames(facts: SongFacts, hidden: HiddenSong[]): SongFacts {
  const { album, chorus, impact } = facts;
  // Joined too, so a title split over two lines still counts.
  const lines = chorus ? [...chorus, chorus.join(' ')] : [];
  const cleanAlbum = album !== null && albumNamesHidden(album, hidden) ? null : album;
  const cleanChorus = textNamesHidden(lines, hidden) ? null : chorus;
  const cleanImpact = textNamesHidden([impact?.text ?? ''], hidden) ? null : impact;

  return { ...facts, album: cleanAlbum, chorus: cleanChorus, impact: cleanImpact };
}

// One guess card's reveal must not give away another's song.
function withoutGiveaways(guess: PreparedGuess, others: PreparedGuess[]): StoredCard {
  const hidden = hiddenSongsOf(others);
  const { reveal } = guess.stored;
  const { didYouKnow, song } = reveal;
  const story = textNamesHidden([didYouKnow?.text ?? ''], hidden) ? null : didYouKnow;
  const facts = song ? withoutNames(song, hidden) : song;
  const stored = { ...guess.stored, reveal: { ...reveal, didYouKnow: story, song: facts } };

  return stored;
}

export function placeGuessCards(
  items: ArrangedItem[],
  guesses: PreparedGuess[],
  rng: Rng,
): ArrangedItem[] {
  const total = items.length + guesses.length;
  const openSpots = items.length > 0 ? total - 1 : total;
  const placed = [...items];
  guessSpots(guesses.length, openSpots, rng).forEach((spot, index) => {
    const guess = guesses[index] as PreparedGuess;
    const others = guesses.filter((other) => other !== guess);
    const stored = withoutGiveaways(guess, others);
    placed.splice(spot, 0, { stored, facts: [], finding: null, chosen: null });
  });

  return placed;
}
