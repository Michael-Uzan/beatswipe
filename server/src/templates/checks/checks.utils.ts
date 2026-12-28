import { CARD_FORMAT } from '@beatswipe/shared';
import type { CardOption, Topic } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { DIFFICULTY, OPTION_IDS } from '../../consts/templates.consts';
import { unquoted } from '../../utils/text.utils';
import type {
  CardAnswer,
  CheckId,
  Difficulty,
  FactKey,
  Finding,
  QuizTrack,
  Rng,
} from '../../types/templates.types';

export interface DatedTrack extends QuizTrack {
  year: number;
}

export interface SongFindingInput {
  checkId: CheckId;
  topic: Topic;
  tracks: QuizTrack[];
  answer: CardAnswer;
  slots: Record<string, string>;
  usedFacts: FactKey[];
  difficulty?: Difficulty;
}

export function yearsText(count: number): string {
  return count === 1 ? '1 year' : `${String(count)} years`;
}

// '"Name"' without feat./bracket tags or a " - Remastered" tail.
export function quotedTitle(name: string): string {
  const withoutBrackets = unquoted(name).replace(/\s*[([][^)\]]*[)\]]/g, '');
  const short = (withoutBrackets.split(' - ')[0] ?? '').trim();

  return `"${short || unquoted(name)}"`;
}

export function trackLabel(track: QuizTrack): string {
  return track.label;
}

// '"A", "B" and "C"'
export function listLabels(tracks: QuizTrack[]): string {
  const labels = tracks.map(trackLabel);
  const last = labels.pop();

  return labels.length > 0 ? `${labels.join(', ')} and ${last ?? ''}` : (last ?? '');
}

export function datedTracks(tracks: QuizTrack[]): DatedTrack[] {
  return tracks.filter((track): track is DatedTrack => track.year !== null);
}

export function songFinding(input: SongFindingInput): Finding {
  const { tracks, difficulty, ...rest } = input;
  const finding: Finding = {
    ...rest,
    trackNumbers: tracks.map((track) => track.number),
    trackIsrcs: tracks.map((track) => track.isrc),
    difficulty: difficulty ?? DIFFICULTY.obvious,
    anchorId: null,
    anchorWorld: null,
  };

  return finding;
}

export function swipeAnswer(truth: boolean): CardAnswer {
  return { format: CARD_FORMAT.swipe, truth };
}

// Shuffles the labels, then names them a–d in their shown order.
export function singleAnswer(correct: string, wrong: string[], rng: Rng): CardAnswer | null {
  const wrongCount = TEMPLATES.optionsPerCard - 1;
  if (wrong.length < wrongCount) {
    return null;
  }
  const labels = rng.shuffle([correct, ...rng.shuffle(wrong).slice(0, wrongCount)]);
  const options: CardOption[] = labels.map((label, index) => ({
    id: OPTION_IDS[index] ?? '',
    label,
  }));
  const correctId = OPTION_IDS[labels.indexOf(correct)] ?? '';
  const answer: CardAnswer = { format: CARD_FORMAT.single, options, correctId };

  return answer;
}

// Multi cards: 2+ correct, the rest wrong, always optionsPerCard options in total.
export function multiAnswer(correct: string[], wrong: string[], rng: Rng): CardAnswer | null {
  const wrongCount = TEMPLATES.optionsPerCard - correct.length;
  if (correct.length < 2 || wrongCount < 1 || wrong.length < wrongCount) {
    return null;
  }
  const labels = rng.shuffle([...correct, ...rng.shuffle(wrong).slice(0, wrongCount)]);
  const options: CardOption[] = labels.map((label, index) => ({
    id: OPTION_IDS[index] ?? '',
    label,
  }));
  const correctIds = options
    .filter((option) => correct.includes(option.label))
    .map((option) => option.id);
  const answer: CardAnswer = { format: CARD_FORMAT.multi, options, correctIds };

  return answer;
}

// The tracks a single/multi card actually shows as options.
export function shownTracks(candidates: QuizTrack[], answer: CardAnswer): QuizTrack[] {
  const labels =
    answer.format === CARD_FORMAT.swipe ? [] : answer.options.map((option) => option.label);

  return candidates.filter((track) => labels.includes(trackLabel(track)));
}

// Pairs keep playlist order (earlier track first).
export function allPairsWhere<T>(items: T[], keep: (a: T, b: T) => boolean): [T, T][] {
  const pairs: [T, T][] = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i] as T;
      const b = items[j] as T;
      if (keep(a, b)) {
        pairs.push([a, b]);
      }
    }
  }

  return pairs;
}

// Shuffled and capped so big playlists stay cheap.
export function pairsWhere<T>(items: T[], keep: (a: T, b: T) => boolean, rng: Rng): [T, T][] {
  return rng.shuffle(allPairsWhere(items, keep)).slice(0, TEMPLATES.maxPairsPerCheck);
}

export function samplePairs<T>(items: T[], rng: Rng): [T, T][] {
  return pairsWhere(items, () => true, rng);
}
