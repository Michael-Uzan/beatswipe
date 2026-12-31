import { ARRANGE_MATHS } from '../../consts/arrange.consts';
import { fillSlots } from '../../templates/render/fillSlots';
import { formatNumber } from '../../utils/number.utils';
import { BEAT_WORDING } from './sound.wording.consts';

export function nearestHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

// 5.5 -> "5½"
export function halvesText(value: number): string {
  const whole = Math.floor(value);
  const half = value > whole ? BEAT_WORDING.half : '';

  return `${formatNumber(whole)}${half}`;
}

// Worked out from the seconds as shown, so the player's own sum agrees.
export function beatsText(shownSeconds: number, bpm: number): string {
  // Whole tenths keep a tie like 0.3 × 150 from drifting below it.
  const scale = 10 ** ARRANGE_MATHS.decimals;
  const beats = (Math.round(shownSeconds * scale) * bpm) / (scale * ARRANGE_MATHS.secondsPerMinute);
  const parts = BEAT_WORDING.underOne.length + 1;
  const quarters = Math.max(1, Math.round(beats * parts));
  if (beats < 1 && quarters < parts) {
    return BEAT_WORDING.underOne[quarters - 1] ?? BEAT_WORDING.one;
  }
  // Half a beat only matters while there are few of them.
  const fine = beats < ARRANGE_MATHS.wholeBeatsFrom ? nearestHalf(beats) : Math.round(beats);
  const rounded = Math.max(1, fine);

  return rounded === 1
    ? BEAT_WORDING.one
    : fillSlots(BEAT_WORDING.many, { count: halvesText(rounded) });
}
