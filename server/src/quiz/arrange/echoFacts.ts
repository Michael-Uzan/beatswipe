import { TEMPLATES } from '../../config/templates.config';
import { ARRANGE_MATHS, DISTANCE_KIND } from '../../consts/arrange.consts';
import { ECHO_MODE, SPACE_ID } from '../../consts/place.consts';
import { FACT_KEY } from '../../consts/templates.consts';
import { fillSlots } from '../../templates/render/fillSlots';
import type { ArrangeContext, DykCandidate } from '../../types/arrange.types';
import type { Comparison, EchoMode } from '../../types/place.types';
import type { CardFact, QuizTrack } from '../../types/templates.types';
import { formatDuration, formatSpan } from '../../utils/duration.utils';
import { formatNumber } from '../../utils/number.utils';
import { factsOnTracks } from './arrange.utils';
import { distanceCandidate } from './distanceFact';
import { beatsText, halvesText, nearestHalf } from './sound.utils';
import { SECONDS_WORDING, SOUND_WORDING } from './sound.wording.consts';

// Fewer than this reads wrong: "would play about 1 times".
const MIN_PLAYS = 2;

interface Line {
  text: string;
  touches: CardFact[];
}

type Wording = (typeof SOUND_WORDING)['tower' | 'stadium'];

const SPEED = String(TEMPLATES.anchors.soundMetresPerSec);

function ofMode(mode: EchoMode, ctx: ArrangeContext): Comparison[] {
  return ctx.comparisons.filter((comparison) => comparison.mode === mode);
}

function wholeKm(metres: number): string {
  return formatNumber(Math.round(metres / ARRANGE_MATHS.metresPerKm));
}

function crossingLine(
  wording: Wording,
  found: Comparison,
  song: QuizTrack,
  ctx: ArrangeContext,
): Line {
  const shown = Number(found.seconds.toFixed(ARRANGE_MATHS.decimals));
  const count = formatNumber(shown);
  const single = shown === 1;
  const slots = {
    label: song.label,
    place: found.text,
    metres: formatNumber(Math.round(found.metres)),
    speed: SPEED,
  };
  const end = {
    text: fillSlots(wording.end, {
      ...slots,
      more: single ? SECONDS_WORDING.oneMore : fillSlots(SECONDS_WORDING.manyMore, { count }),
    }),
    touches: [],
  };
  const { bpm } = song;
  if (bpm === null) {
    return end;
  }
  const tempo = {
    text: fillSlots(wording.tempo, {
      ...slots,
      bpm: String(bpm),
      beats: beatsText(shown, bpm),
      seconds: single ? SECONDS_WORDING.one : fillSlots(SECONDS_WORDING.many, { count }),
      s: count,
    }),
    touches: factsOnTracks([song.number], [FACT_KEY.tempo]),
  };

  return ctx.rng.pick([tempo, end]);
}

// One tower and one stadium, each with one of the card's songs, picked by seed.
function crossing(
  mode: EchoMode,
  wording: Wording,
  kindKey: string,
  cardTracks: QuizTrack[],
  ctx: ArrangeContext,
): DykCandidate[] {
  const places = ofMode(mode, ctx);
  if (places.length === 0 || cardTracks.length === 0) {
    return [];
  }
  const found = ctx.rng.pick(places);
  const song = ctx.rng.pick(cardTracks);
  const { text, touches } = crossingLine(wording, found, song, ctx);

  return [distanceCandidate(text, found, kindKey, touches)];
}

function moonLine({ metres, seconds }: Comparison, ctx: ArrangeContext): Line | null {
  const known = ctx.playlistLengthsSec.filter((length) => length > 0);
  const total = known.reduce((sum, length) => sum + length, 0);
  if (known.length < ARRANGE_MATHS.minTracks || seconds / total < MIN_PLAYS) {
    return null;
  }
  const slots = {
    count: formatNumber(Number((seconds / total).toPrecision(2))),
    km: wholeKm(metres),
    speed: SPEED,
    days: formatNumber(Math.round(seconds / ARRANGE_MATHS.secondsPerDay)),
    time: formatSpan(Math.round(total / ARRANGE_MATHS.secondsPerMinute)),
  };

  return { text: fillSlots(SOUND_WORDING.moon, slots), touches: [] };
}

function stationLine(
  { metres, seconds }: Comparison,
  cardTracks: QuizTrack[],
  ctx: ArrangeContext,
): Line | null {
  const minutes = Math.round(seconds / ARRANGE_MATHS.secondsPerMinute);
  // Counted from the shown minutes, like the beats from the shown seconds.
  const playsOf = (song: QuizTrack) =>
    nearestHalf((minutes * ARRANGE_MATHS.secondsPerMinute) / song.durationSec);
  const fitting = cardTracks.filter((song) => song.durationSec > 0 && playsOf(song) >= MIN_PLAYS);
  if (fitting.length === 0) {
    return null;
  }
  const song = ctx.rng.pick(fitting);
  const slots = {
    label: song.label,
    count: halvesText(playsOf(song)),
    km: wholeKm(metres),
    speed: SPEED,
    minutes: formatNumber(minutes),
    time: formatDuration(song.durationSec),
  };
  const touches = factsOnTracks([song.number], [FACT_KEY.length]);

  return { text: fillSlots(SOUND_WORDING.iss, slots), touches };
}

function spaceLine(found: Comparison, cardTracks: QuizTrack[], ctx: ArrangeContext): Line | null {
  if (found.placeIds.includes(SPACE_ID.moon)) {
    return moonLine(found, ctx);
  }

  return found.placeIds.includes(SPACE_ID.iss) ? stationLine(found, cardTracks, ctx) : null;
}

function spaceFact(cardTracks: QuizTrack[], ctx: ArrangeContext): DykCandidate[] {
  const usable = ofMode(ECHO_MODE.space, ctx).flatMap((found) => {
    const line = spaceLine(found, cardTracks, ctx);

    return line ? [distanceCandidate(line.text, found, DISTANCE_KIND.space, line.touches)] : [];
  });

  return usable.length > 0 ? [ctx.rng.pick(usable)] : [];
}

export function echoFacts(cardTracks: QuizTrack[], ctx: ArrangeContext): DykCandidate[] {
  const { tower, stadium } = SOUND_WORDING;
  const fall = crossing(ECHO_MODE.tower, tower, DISTANCE_KIND.tower, cardTracks, ctx);
  const concert = crossing(ECHO_MODE.stadium, stadium, DISTANCE_KIND.stadium, cardTracks, ctx);

  return [...fall, ...concert, ...spaceFact(cardTracks, ctx)];
}
