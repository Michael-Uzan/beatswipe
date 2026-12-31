import { TEMPLATES } from '../../config/templates.config';
import { ARRANGE_MATHS, DISTANCE_KIND } from '../../consts/arrange.consts';
import { TRAVEL_MODE } from '../../consts/place.consts';
import { FACT_KEY } from '../../consts/templates.consts';
import { findComparison } from '../../places/findComparison';
import { kmPerHourOf } from '../../places/speed';
import { fillSlots } from '../../templates/render/fillSlots';
import type { ArrangeContext, DykCandidate } from '../../types/arrange.types';
import type { CardFact, QuizTrack } from '../../types/templates.types';
import { formatDuration, formatSpan } from '../../utils/duration.utils';
import { formatNumber } from '../../utils/number.utils';
import { DISTANCE_WORDING } from './arrange.wording.consts';
import { factsOnTracks } from './arrange.utils';
import { distanceCandidate, shownKm } from './distanceFact';

const TRIP_MODES = [TRAVEL_MODE.walk, TRAVEL_MODE.run, TRAVEL_MODE.drive];

interface Music {
  seconds: number;
  wording: string;
  touches: CardFact[];
  kindKey: string;
}

function totalOf(lengths: number[]): number {
  return lengths.reduce((sum, length) => sum + length, 0);
}

function spanOf(seconds: number): string {
  return formatSpan(Math.round(seconds / ARRANGE_MATHS.secondsPerMinute));
}

// Modes are tried in random order until one has a trip that lasts as long.
function tripFact(music: Music, ctx: ArrangeContext): DykCandidate[] {
  const { seconds, wording, touches, kindKey } = music;
  for (const mode of ctx.rng.shuffle(TRIP_MODES)) {
    const found = findComparison(seconds, mode, ctx.comparisons, ctx.rng);
    if (found) {
      const slots = {
        trip: found.text,
        km: shownKm(found.metres),
        speed: String(kmPerHourOf(mode)),
        music: wording,
      };
      const text = fillSlots(DISTANCE_WORDING.trip, slots);

      return [distanceCandidate(text, found, kindKey, touches)];
    }
  }

  return [];
}

// A total over only some of the card's songs would be wrong, so every length must be known.
function knownCard(cardTracks: QuizTrack[]): boolean {
  return cardTracks.length > 0 && cardTracks.every((track) => track.durationSec > 0);
}

function lengthFacts(cardTracks: QuizTrack[]): CardFact[] {
  const numbers = cardTracks.map((track) => track.number);

  return factsOnTracks(numbers, [FACT_KEY.length]);
}

export function cardTripFact(cardTracks: QuizTrack[], ctx: ArrangeContext): DykCandidate[] {
  const [first] = cardTracks;
  if (!first || !knownCard(cardTracks)) {
    return [];
  }
  const seconds = totalOf(cardTracks.map((track) => track.durationSec));
  const isSong = cardTracks.length === 1;
  const slots = {
    label: first.label,
    count: String(cardTracks.length),
    time: isSong ? formatDuration(seconds) : spanOf(seconds),
  };
  const opening = isSong ? DISTANCE_WORDING.music.song : DISTANCE_WORDING.music.card;
  const wording = fillSlots(opening, slots);
  const touches = lengthFacts(cardTracks);

  return tripFact({ seconds, wording, touches, kindKey: DISTANCE_KIND.cardTrip }, ctx);
}

// Names no song, so it touches nothing.
export function playlistTripFact(ctx: ArrangeContext): DykCandidate[] {
  const known = ctx.playlistLengthsSec.filter((length) => length > 0);
  if (known.length < ARRANGE_MATHS.minTracks) {
    return [];
  }
  const seconds = totalOf(known);
  const slots = { count: String(known.length), time: spanOf(seconds) };
  const wording = fillSlots(DISTANCE_WORDING.music.playlist, slots);

  return tripFact({ seconds, wording, touches: [], kindKey: DISTANCE_KIND.playlistTrip }, ctx);
}

// Only one song can be held against the straight line sound covers while it plays.
export function cardSoundFact(cardTracks: QuizTrack[], ctx: ArrangeContext): DykCandidate[] {
  const [first] = cardTracks;
  if (!first || cardTracks.length !== 1 || !knownCard(cardTracks)) {
    return [];
  }
  const seconds = first.durationSec;
  const found = findComparison(seconds, TRAVEL_MODE.sound, ctx.comparisons, ctx.rng);
  if (!found) {
    return [];
  }
  const slots = {
    label: first.label,
    time: formatDuration(seconds),
    seconds: formatNumber(Math.round(seconds)),
    speed: String(TEMPLATES.anchors.soundMetresPerSec),
    km: shownKm(seconds * TEMPLATES.anchors.soundMetresPerSec),
    distance: found.text,
  };
  const text = fillSlots(DISTANCE_WORDING.sound, slots);

  return [distanceCandidate(text, found, DISTANCE_KIND.cardSound, lengthFacts(cardTracks))];
}
