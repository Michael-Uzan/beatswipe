import { TEMPLATES } from '../../config/templates.config';
import { ARRANGE_MATHS, DYK_KIND, DYK_TIER } from '../../consts/arrange.consts';
import { FACT_KEY } from '../../consts/templates.consts';
import type { DykCandidate } from '../../types/arrange.types';
import type { QuizTrack, Rng } from '../../types/templates.types';
import { formatDuration } from '../../utils/duration.utils';
import { formatNumber } from '../../utils/number.utils';
import { ARRANGE_WORDING } from './arrange.wording.consts';
import { factsOnTracks, makeCandidate, phrase } from './arrange.utils';

function oneDecimal(value: number): string {
  const scale = 10 ** ARRANGE_MATHS.decimals;

  return formatNumber(Math.round(value * scale) / scale);
}

function walkLine(tracks: QuizTrack[], rng: Rng): string {
  const totalSec = tracks.reduce((sum, track) => sum + track.durationSec, 0);
  const minutes = Math.round(totalSec / ARRANGE_MATHS.secondsPerMinute);
  const pace = TEMPLATES.anchors.walkingKmPerHour;
  // From the shown minutes, so the sum on the card checks out by hand.
  const walkKm = (minutes * pace) / ARRANGE_MATHS.secondsPerMinute;

  return phrase(
    ARRANGE_WORDING.walk,
    {
      count: String(tracks.length),
      minutes: formatNumber(minutes),
      pace: String(pace),
      km: oneDecimal(walkKm),
    },
    rng,
  );
}

function soundLine(track: QuizTrack, rng: Rng): string {
  const speed = TEMPLATES.anchors.soundMetresPerSec;
  const soundKm = (track.durationSec * speed) / ARRANGE_MATHS.metresPerKm;
  const slots = {
    label: track.label,
    length: formatDuration(track.durationSec),
    seconds: formatNumber(track.durationSec),
    speed: String(speed),
    km: oneDecimal(soundKm),
  };

  return phrase(ARRANGE_WORDING.sound, slots, rng);
}

// Two or more songs add up to a walk; one song only gets the sound-distance line.
export function funMaths(cardTracks: QuizTrack[], rng: Rng): DykCandidate[] {
  const known = cardTracks.filter((track) => track.durationSec > 0);
  const [first] = known;
  if (!first) {
    return [];
  }
  const isWalk = known.length >= ARRANGE_MATHS.minTracks;
  const text = isWalk ? walkLine(known, rng) : soundLine(first, rng);
  const kindKey = isWalk ? DYK_KIND.mathsWalk : DYK_KIND.mathsSound;
  const touches = factsOnTracks(
    known.map((track) => track.number),
    [FACT_KEY.length],
  );

  const seenKey = `maths:${known.map((track) => track.number).join('-')}`;

  return [makeCandidate(DYK_TIER.maths, text, touches, { seenKey, kindKey })];
}
