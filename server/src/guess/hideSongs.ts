import { quotedTitle } from '../templates/checks/checks.utils';
import { cardSlots } from '../templates/render/cardSlots';
import { fillSlots } from '../templates/render/fillSlots';
import { wordingFor } from '../templates/render/wordingFor';
import type { DykCandidate } from '../types/arrange.types';
import type { HiddenSong, PreparedGuess } from '../types/guess.types';
import type { Finding, QuizTrack } from '../types/templates.types';
import { unquoted } from '../utils/text.utils';
import { displayTitle } from './guessTitle.utils';
import { mentionsSong } from './mentionsSong.utils';

// Card labels cut a title shorter than the guess title does, so both names are hidden.
export function hiddenSongsOf(guesses: PreparedGuess[]): HiddenSong[] {
  return guesses.flatMap(({ track }) => {
    const titles = new Set([displayTitle(track.title), unquoted(quotedTitle(track.title))]);

    return [...titles].map((title) => ({ number: track.number, title }));
  });
}

export function textNamesHidden(texts: string[], hidden: HiddenSong[]): boolean {
  return texts.some((text) => hidden.some(({ title }) => mentionsSong(text, title)));
}

function touchesHidden(trackNumbers: number[], hidden: HiddenSong[]): boolean {
  return hidden.some(({ number }) => trackNumbers.includes(number));
}

export function findingNamesHidden(finding: Finding, hidden: HiddenSong[]): boolean {
  const { trackNumbers, extraFacts = [], slots, answer } = finding;
  const numbers = [...trackNumbers, ...extraFacts.map((fact) => fact.trackNumber)];
  const labels = 'options' in answer ? answer.options.map((option) => option.label) : [];

  return (
    touchesHidden(numbers, hidden) || textNamesHidden([...Object.values(slots), ...labels], hidden)
  );
}

// Wording also prints track data the finding doesn't carry, such as the song a track is based on.
export function cardNamesHidden(
  finding: Finding,
  tracks: QuizTrack[],
  hidden: HiddenSong[],
): boolean {
  if (hidden.length === 0) {
    return false;
  }
  const { prompts, explanation } = wordingFor(finding);
  const slots = cardSlots(finding, tracks);
  const texts = [...prompts, explanation].map((template) => fillSlots(template, slots));

  return textNamesHidden(texts, hidden);
}

export function candidateNamesHidden(candidate: DykCandidate, hidden: HiddenSong[]): boolean {
  const numbers = candidate.touches.map((fact) => fact.trackNumber);

  return touchesHidden(numbers, hidden) || textNamesHidden([candidate.text], hidden);
}
