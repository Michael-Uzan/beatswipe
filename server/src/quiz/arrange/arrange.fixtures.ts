import { TOPIC } from '@beatswipe/shared';
import type { Topic } from '@beatswipe/shared';

import type { ArrangeContext, ArrangeItem } from '../../types/arrange.types';
import { secondsFor } from '../../places/speed';
import type { Comparison } from '../../types/place.types';
import type { CardAnswer, Finding, QuizTrack } from '../../types/templates.types';
import { CHECK_ID } from '../../consts/templates.consts';
import { factsOf } from '../../templates/factsOf';
import { createRng } from '../../utils/random.utils';
import { storedCard } from '../quiz.fixtures';
import { findingOf, singleOf } from './clues.fixtures';

export function itemOf(id: string, finding: Finding, topic: Topic = TOPIC.songStats): ArrangeItem {
  const stored = storedCard(id);
  const card = { ...stored.card, topics: [topic], trackNumbers: finding.trackNumbers };

  return { stored: { ...stored, card }, facts: factsOf(finding), finding };
}

// A card with no finding: facts only, no candidates, no payoff.
export function aiItemOf(id: string, topic: Topic, facts: ArrangeItem['facts'] = []): ArrangeItem {
  const stored = storedCard(id);

  return { stored: { ...stored, card: { ...stored.card, topics: [topic] } }, facts, finding: null };
}

export function fillerItem(id: string, track: QuizTrack, topic?: Topic): ArrangeItem {
  const answer: CardAnswer = singleOf(['one', 'two', 'three', 'four'], 'one');

  return itemOf(id, findingOf(CHECK_ID.longest, [track], answer), topic);
}

export function keyPayoffItem(id: string, track: QuizTrack): ArrangeItem {
  const labels = ['A minor', 'C major', 'E minor', 'G major'];

  return itemOf(id, findingOf(CHECK_ID.whichKey, [track], singleOf(labels, 'A minor')));
}

export function comparisonOf(mode: Comparison['mode'], seconds: number, id: string): Comparison {
  const sourceUrl = `https://example.org/${id}`;
  const metres = seconds / secondsFor(1, mode);
  const text = `place ${id}`;

  return { key: id, mode, metres, seconds, placeIds: [id], text, sourceUrl };
}

// A rung every 5% from 10 seconds to about ten days, so every length finds a trip.
export function comparisonLadder(mode: Comparison['mode']): Comparison[] {
  return Array.from({ length: 236 }, (_, index) =>
    comparisonOf(mode, 10 * 1.05 ** index, `${mode}-${index}`),
  );
}

export function arrangeContext(overrides: Partial<ArrangeContext> = {}): ArrangeContext {
  const context: ArrangeContext = {
    tracks: [],
    anchors: [],
    comparisons: [],
    playlistLengthsSec: [],
    currentYear: 2026,
    rng: createRng('arrange'),
    hidden: [],
  };

  return { ...context, ...overrides };
}
