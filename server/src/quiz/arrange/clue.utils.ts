import { CARD_FORMAT } from '@beatswipe/shared';
import type { CardOption } from '@beatswipe/shared';

import { DYK_TIER } from '../../consts/arrange.consts';
import type { Clue } from '../../types/arrange.types';
import type { CardFact, Finding, QuizTrack, Rng } from '../../types/templates.types';
import { factsOf } from '../../templates/factsOf';
import { uniqueFacts } from './arrange.utils';
import { correctIdsOf } from './narrows';

export interface ClueInput {
  payoff: Finding;
  tracks: QuizTrack[];
  rng: Rng;
  currentYear: number;
}

export type ClueMaker = (input: ClueInput) => Clue | null;

export function optionsOf(payoff: Finding): CardOption[] {
  return payoff.answer.format === CARD_FORMAT.swipe ? [] : payoff.answer.options;
}

export function correctLabelsOf(payoff: Finding): string[] {
  const correct = correctIdsOf(payoff);

  return optionsOf(payoff)
    .filter((option) => correct.includes(option.id))
    .map((option) => option.label);
}

export function payoffTracks(input: ClueInput): QuizTrack[] {
  return input.tracks.filter((track) => input.payoff.trackNumbers.includes(track.number));
}

export function idsWhere(options: CardOption[], keep: (label: string) => boolean): string[] {
  return options.filter((option) => keep(option.label)).map((option) => option.id);
}

// Touches the payoff's own facts plus any other song fact the text reveals.
export function buildClue(
  payoff: Finding,
  text: string,
  rulesOut: string[],
  extraTouches: CardFact[] = [],
): Clue {
  const touches = uniqueFacts([...factsOf(payoff), ...extraTouches]);

  return { text, sourceUrl: null, tier: DYK_TIER.clue, touches, rulesOut, seenKey: text };
}
