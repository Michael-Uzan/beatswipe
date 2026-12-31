import { TOPIC } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { KEY_MODE } from '../../consts/enrich.consts';
import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import type { MusicalKey } from '../../types/enrich.types';
import type {
  CardAnswer,
  CheckContext,
  CheckId,
  Finding,
  QuizTrack,
} from '../../types/templates.types';
import { formatKey, relativeOf, sameKey, shiftKey, spelledTonic } from '../../utils/musicKey.utils';
import {
  multiAnswer,
  pickManyWhere,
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

function minorMajorMulti(keyed: KeyedTrack[], ctx: CheckContext): Finding[] {
  return Object.values(KEY_MODE).flatMap((mode) => {
    const answer = pickManyWhere(keyed, (track) => track.key.mode === mode, ctx.rng);

    return answer
      ? [keyFinding(CHECK_ID.minorMajor, shownTracks(keyed, answer), answer, { mode })]
      : [];
  });
}

export function minorMajor(ctx: CheckContext): Finding[] {
  const keyed = keyedTracks(ctx.tracks);
  const swipes = keyed.flatMap((track) =>
    Object.values(KEY_MODE).map((mode) =>
      keyFinding(CHECK_ID.minorMajor, [track], swipeAnswer(track.key.mode === mode), {
        track: trackLabel(track),
        mode,
      }),
    ),
  );

  return [...swipes, ...minorMajorMulti(keyed, ctx)];
}

// Other songs' real keys first, then neighbours; both modes, so neither side can run short.
function keyDistractors(track: KeyedTrack, keyed: KeyedTrack[], ctx: CheckContext): string[] {
  const otherTracks = ctx.rng.shuffle(keyed.map((other) => other.key));
  const neighbours = Object.values(KEY_MODE).flatMap((mode) =>
    NEIGHBOUR_STEPS.map((steps) => shiftKey({ tonic: track.key.tonic, mode }, steps)),
  );
  const wrong = [...otherTracks, ...neighbours].filter((key) => !sameKey(key, track.key));
  const sameMode = wrong.filter((key) => key.mode === track.key.mode);
  const otherMode = wrong.filter((key) => key.mode !== track.key.mode);
  const { sameModeWrong, otherModeWrong } = TEMPLATES.whichKey;

  return [
    ...[...new Set(sameMode.map(formatKey))].slice(0, sameModeWrong),
    ...[...new Set(otherMode.map(formatKey))].slice(0, otherModeWrong),
  ];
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
  const { tonic } = TEMPLATES.tuningNote;

  return keyedTracks(ctx.tracks).map((track) => {
    const isNote = track.key.tonic === tonic;
    const slots = {
      track: trackLabel(track),
      note: tonic,
      homeNote: spelledTonic(track.key),
      noteTail: isNote ? '' : `, not ${tonic}`,
    };

    return keyFinding(CHECK_ID.tuningNote, [track], swipeAnswer(isNote), slots);
  });
}
