import type { Topic } from '@beatswipe/shared';

import type { CheckId, FactKey, Finding, QuizTrack, Rng } from '../../types/templates.types';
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
}

export function extremeFindings(input: ExtremeInput, rng: Rng): Finding[] {
  const { checkId, topic, usedFacts, sorted, clearWinner, valueOf } = input;
  const [top, runnerUp] = sorted;
  if (!top || !runnerUp || !clearWinner(top, runnerUp)) {
    return [];
  }
  const base = { checkId, topic, usedFacts };
  const swipes = sorted.map((track) =>
    songFinding({
      ...base,
      tracks: [track],
      answer: swipeAnswer(track === top),
      slots: { track: trackLabel(track), value: valueOf(track), topValue: valueOf(top) },
    }),
  );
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
