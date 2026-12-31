import type { Topic } from '@beatswipe/shared';

import { CHECK_FACTS } from '../../consts/cardFacts.consts';
import type {
  CardFact,
  CheckId,
  FactKey,
  Finding,
  QuizTrack,
  Rng,
} from '../../types/templates.types';
import { shownTracks, singleAnswer, songFinding, swipeAnswer, trackLabel } from './checks.utils';

export interface ExtremeInput {
  checkId: CheckId;
  topic: Topic;
  usedFacts: FactKey[];
  // Best first: oldest, longest, most popular…
  sorted: QuizTrack[];
  // A tie or a close runner-up means no card at all, never a coin flip.
  clearWinner: (top: QuizTrack, runnerUp: QuizTrack) => boolean;
  valueOf: (track: QuizTrack) => string;
  // Shown instead of the top value on the true swipe, whose own value is already in the line.
  topLabel?: string;
  // Shown instead of the bare top value on a false swipe, so the reveal can name the winner.
  topText?: (top: QuizTrack) => string;
}

export function extremeFindings(input: ExtremeInput, rng: Rng): Finding[] {
  const { checkId, topic, usedFacts, sorted, clearWinner, valueOf, topLabel, topText } = input;
  const [top, runnerUp] = sorted;
  if (!top || !runnerUp || !clearWinner(top, runnerUp)) {
    return [];
  }
  const base = { checkId, topic, usedFacts };
  // A false reveal that names the winner also gives away the winner's own fact.
  const winnerFacts = [...CHECK_FACTS[checkId], ...usedFacts].map((key): CardFact => ({
    trackNumber: top.number,
    key,
  }));
  const swipes = sorted.map((track) => {
    const isTop = track === top;
    const extra = !isTop && topText ? { extraFacts: winnerFacts } : {};
    const topValue = (isTop ? topLabel : topText?.(top)) ?? valueOf(top);

    return songFinding({
      ...base,
      ...extra,
      tracks: [track],
      answer: swipeAnswer(isTop),
      slots: { track: trackLabel(track), value: valueOf(track), topValue },
    });
  });
  const others = sorted.slice(1);
  const answer = singleAnswer(trackLabel(top), others.map(trackLabel), rng);
  const single = answer
    ? [
        songFinding({
          ...base,
          tracks: shownTracks(sorted, answer),
          answer,
          slots: { topValue: valueOf(top) },
        }),
      ]
    : [];

  return [...swipes, ...single];
}
