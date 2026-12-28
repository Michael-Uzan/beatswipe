import { CARD_FORMAT, TOPIC } from '@beatswipe/shared';

import type { CHECK_ID } from '../../consts/templates.consts';
import type { CardAnswer, Finding, QuizTrack } from '../../types/templates.types';
import { songFinding } from '../../templates/checks/checks.utils';

type CheckId = (typeof CHECK_ID)[keyof typeof CHECK_ID];

const OPTION_IDS = ['a', 'b', 'c', 'd'];

export function singleOf(labels: string[], correct: string): CardAnswer {
  const options = labels.map((label, index) => ({ id: OPTION_IDS[index] ?? '', label }));
  const correctId = options.find((option) => option.label === correct)?.id ?? '';

  return { format: CARD_FORMAT.single, options, correctId };
}

export function findingOf(
  checkId: CheckId,
  tracks: QuizTrack[],
  answer: CardAnswer,
  slots: Record<string, string> = {},
): Finding {
  return songFinding({ checkId, topic: TOPIC.lyrics, tracks, answer, slots, usedFacts: [] });
}
