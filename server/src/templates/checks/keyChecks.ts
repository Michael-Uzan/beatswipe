import { TOPIC } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { KEY_MODE } from '../../consts/enrich.consts';
import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import type { KeyMode, MusicalKey } from '../../types/enrich.types';
import type {
  CardAnswer,
  CheckContext,
  CheckId,
  Finding,
  QuizTrack,
} from '../../types/templates.types';
import { formatKey, relativeOf, sameKey, shiftKey } from '../../utils/musicKey.utils';
import {
  multiAnswer,
  samplePairs,
  shownTracks,
  singleAnswer,
  songFinding,
  swipeAnswer,
  trackLabel,
} from './checks.utils';

interface KeyedTrack extends QuizTrack {
  key: MusicalKey;
}

// Moved keys used after other tracks' real keys run out.
const NEIGHBOUR_STEPS = [1, -1, 2, -2];

function keyedTracks(tracks: QuizTrack[]): KeyedTrack[] {
  return tracks.filter((track): track is KeyedTrack => track.key !== null);
}

function keyFinding(
  checkId: CheckId,
  tracks: QuizTrack[],
  answer: CardAnswer,
  slots: Record<string, string>,
): Finding {
  return songFinding({
    checkId,
    topic: TOPIC.musicTheory,
    tracks,
    answer,
    slots,
    usedFacts: [FACT_KEY.tempo],
  });
}

export function minorMajor(ctx: CheckContext): Finding[] {
  return keyedTracks(ctx.tracks).flatMap((track) =>
    Object.values(KEY_MODE).map((mode) =>
      keyFinding(CHECK_ID.minorMajor, [track], swipeAnswer(track.key.mode === mode), {
        track: trackLabel(track),
        mode,
      }),
    ),
  );
}

function modeOf(label: string): string {
  return label.split(' ')[1] ?? '';
}

// Keeps both modes among the options so the mode clue can narrow without deciding.
function mixModes(unique: string[], real: KeyMode, size: number): string[] {
  const picked = unique.slice(0, size);
  const rest = unique.slice(size);
  const wantMode = (same: boolean) => (label: string) => (modeOf(label) === real) === same;
  for (const same of [true, false]) {
    const missing = !picked.some(wantMode(same));
    const spare = rest.find(wantMode(same));
    const swapAt = picked.findLastIndex(wantMode(!same));
    if (missing && spare !== undefined && swapAt >= 0) {
      picked[swapAt] = spare;
    }
  }

  return picked;
}

function keyDistractors(track: KeyedTrack, keyed: KeyedTrack[], ctx: CheckContext): string[] {
  const real = formatKey(track.key);
  const otherTracks = ctx.rng.shuffle(keyed.map((other) => formatKey(other.key)));
  const otherMode = track.key.mode === KEY_MODE.minor ? KEY_MODE.major : KEY_MODE.minor;
  const moved = [
    ...NEIGHBOUR_STEPS.map((steps) => formatKey(shiftKey(track.key, steps))),
    formatKey({ tonic: track.key.tonic, mode: otherMode }),
  ];
  const unique = [...new Set([...otherTracks, ...moved])].filter((label) => label !== real);

  return mixModes(unique, track.key.mode, TEMPLATES.optionsPerCard - 1);
}

export function whichKey(ctx: CheckContext): Finding[] {
  const keyed = keyedTracks(ctx.tracks);

  return keyed.flatMap((track) => {
    const answer = singleAnswer(formatKey(track.key), keyDistractors(track, keyed, ctx), ctx.rng);

    return answer
      ? [keyFinding(CHECK_ID.whichKey, [track], answer, { track: trackLabel(track) })]
      : [];
  });
}

function sharedKeyMulti(keyed: KeyedTrack[], ctx: CheckContext): Finding[] {
  const byKey = new Map<string, KeyedTrack[]>();
  for (const track of ctx.rng.shuffle(keyed)) {
    const label = formatKey(track.key);
    byKey.set(label, [...(byKey.get(label) ?? []), track]);
  }
  const groups = [...byKey.values()];

  return groups.flatMap((group) => {
    const shown = group.slice(0, 2);
    const others = groups.filter((other) => other !== group).map((other) => other[0] as KeyedTrack);
    const answer = multiAnswer(shown.map(trackLabel), others.map(trackLabel), ctx.rng);

    return answer
      ? [keyFinding(CHECK_ID.sharedKey, shownTracks([...shown, ...others], answer), answer, {})]
      : [];
  });
}

export function sharedKey(ctx: CheckContext): Finding[] {
  const keyed = keyedTracks(ctx.tracks);
  const swipes = samplePairs(keyed, ctx.rng).map(([a, b]) =>
    keyFinding(CHECK_ID.sharedKey, [a, b], swipeAnswer(sameKey(a.key, b.key)), {
      trackA: trackLabel(a),
      trackB: trackLabel(b),
    }),
  );

  return [...swipes, ...sharedKeyMulti(keyed, ctx)];
}

// Only mixed-mode pairs: two songs in the same key share notes too, which would confuse.
export function relativeKeys(ctx: CheckContext): Finding[] {
  return samplePairs(keyedTracks(ctx.tracks), ctx.rng).flatMap(([a, b]) => {
    if (a.key.mode === b.key.mode) {
      return [];
    }
    const answer = swipeAnswer(sameKey(relativeOf(a.key), b.key));

    return [
      keyFinding(CHECK_ID.relativeKeys, [a, b], answer, {
        trackA: trackLabel(a),
        trackB: trackLabel(b),
      }),
    ];
  });
}

export function tuningNote(ctx: CheckContext): Finding[] {
  const { tonic, hz } = TEMPLATES.tuningNote;

  return keyedTracks(ctx.tracks).map((track) =>
    keyFinding(CHECK_ID.tuningNote, [track], swipeAnswer(track.key.tonic === tonic), {
      track: trackLabel(track),
      note: tonic,
      hz: String(hz),
    }),
  );
}
