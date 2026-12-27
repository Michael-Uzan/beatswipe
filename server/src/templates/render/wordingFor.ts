import type { Comparison, MeasureUnit } from '../../types/anchor.types';
import type { Finding, FormatWording, Wording } from '../../types/templates.types';
import { ANCHOR_WORDING, SONG_WORDING } from '../wording/allWording';

// Song cards are worded per check; anchor cards per song measure and comparison.
export function wordingFor(finding: Finding): Wording {
  const { format } = finding.answer;
  let formats: FormatWording | undefined;
  let key: string = finding.checkId;
  if (finding.anchorId === null) {
    formats = SONG_WORDING[finding.checkId];
  } else {
    const unit = finding.slots.unit as MeasureUnit;
    const comparison = finding.slots.comparison as Comparison;
    formats = ANCHOR_WORDING[unit]?.[comparison];
    key = `${unit}.${comparison}`;
  }
  const wording = formats?.[format];
  if (!wording) {
    throw new Error(`no wording for ${key}.${format}`);
  }

  return wording;
}
