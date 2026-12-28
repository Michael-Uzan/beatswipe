import { TEMPLATES } from '../../config/templates.config';
import { ANCHOR_KIND, COMPARISON, ONE_WAY_UNITS } from '../../consts/anchor.consts';
import { MEASURE_FACT } from '../../consts/cardFacts.consts';
import { CHECK_ID, DIFFICULTY } from '../../consts/templates.consts';
import type { Anchor, AnchorKind, Comparison, Measure } from '../../types/anchor.types';
import type { CheckId, Finding } from '../../types/templates.types';
import { formatDuration } from '../../utils/duration.utils';
import { formatNumber } from '../../utils/number.utils';
import { swipeAnswer, yearsText } from '../checks/checks.utils';

const METRES_PER_KM = 1000;

const ANCHOR_CHECK_ID: Record<Exclude<AnchorKind, typeof ANCHOR_KIND.fact>, CheckId> = {
  duration: CHECK_ID.anchorDuration,
  year: CHECK_ID.anchorYear,
  span: CHECK_ID.anchorSpan,
  rate: CHECK_ID.anchorRate,
  count: CHECK_ID.anchorCount,
  distance: CHECK_ID.anchorDistance,
};

// Fact anchors have no song in them, so they have no check and make no card.
export function anchorCheckId(anchor: Anchor): CheckId | null {
  return anchor.kind === ANCHOR_KIND.fact ? null : ANCHOR_CHECK_ID[anchor.kind];
}

export function formatMeasureValue(kind: AnchorKind, value: number): string {
  if (kind === ANCHOR_KIND.duration) {
    return formatDuration(value);
  }
  if (kind === ANCHOR_KIND.distance && value >= METRES_PER_KM) {
    return `${(value / METRES_PER_KM).toFixed(1)} km`;
  }

  if (kind === ANCHOR_KIND.year) {
    return String(value);
  }

  return kind === ANCHOR_KIND.distance ? `${formatNumber(value)} m` : formatNumber(value);
}

// Too close to the anchor = no card (spec §7.2).
function marginFor(anchor: Anchor, value: number): number {
  const { margins, anchors } = TEMPLATES;
  if (anchor.kind === ANCHOR_KIND.duration) {
    return Math.max(margins.durationSec, value * margins.durationRatio);
  }
  if (anchor.kind === ANCHOR_KIND.rate) {
    return margins.bpm;
  }
  const ratioKind = anchor.kind === ANCHOR_KIND.span || anchor.kind === ANCHOR_KIND.distance;

  return ratioKind ? value * anchors.ratioMargin : 0;
}

function valueTruth(
  measure: number,
  anchor: Anchor,
  value: number,
  comparison: Comparison,
): boolean | null {
  const diff = measure - value;
  if (Math.abs(diff) <= marginFor(anchor, value)) {
    return null;
  }
  const above = diff > 0;
  if (comparison === COMPARISON.more || comparison === COMPARISON.after) {
    return above;
  }

  return comparison === COMPARISON.less || comparison === COMPARISON.before ? !above : null;
}

function rangeTruth(measure: number, anchor: Anchor, comparison: Comparison): boolean | null {
  const { range } = anchor;
  if (!range) {
    return null;
  }
  const edge = anchor.kind === ANCHOR_KIND.rate ? TEMPLATES.margins.bpm : 0;
  const outsideRatio = TEMPLATES.margins.rangeOutsideRatio;
  const inside = measure >= range.min + edge && measure <= range.max - edge;
  const outside =
    measure <= range.min * (1 - outsideRatio) || measure >= range.max * (1 + outsideRatio);
  if (!inside && !outside) {
    return null;
  }
  if (comparison === COMPARISON.inside) {
    return inside;
  }

  return comparison === COMPARISON.outside ? outside : null;
}

function truthAndCount(
  measure: Measure,
  anchor: Anchor,
  comparison: Comparison,
): { truth: boolean | null; n: number | null } {
  if (measure.kind !== anchor.kind) {
    return { truth: null, n: null };
  }
  if (anchor.value === null) {
    return { truth: rangeTruth(measure.value, anchor, comparison), n: null };
  }
  if (comparison === COMPARISON.fitsTimes) {
    const times = anchor.value > 0 ? Math.floor(measure.value / anchor.value) : 0;

    return times >= TEMPLATES.anchors.minFitsTimes
      ? { truth: true, n: times }
      : { truth: null, n: null };
  }

  return { truth: valueTruth(measure.value, anchor, anchor.value, comparison), n: null };
}

function anchorValueLabel(anchor: Anchor): string {
  if (anchor.range) {
    return `${anchor.range.min}–${anchor.range.max}`;
  }

  return anchor.value === null ? '' : formatMeasureValue(anchor.kind, anchor.value);
}

export function anchorSlots(anchor: Anchor, comparison: Comparison): Record<string, string> {
  return {
    subject: anchor.subject,
    fact: anchor.fact,
    anchorValue: anchorValueLabel(anchor),
    anchorUnit: anchor.unit,
    comparison,
  };
}

// One swipe statement joining a song measure and an anchor; null when it can't be told apart safely.
export function compareToAnchor(
  measure: Measure,
  anchor: Anchor,
  comparison: Comparison,
): Finding | null {
  const checkId = anchorCheckId(anchor);
  const { truth, n } = truthAndCount(measure, anchor, comparison);
  const oneWay = ONE_WAY_UNITS.includes(measure.unit);
  if (!checkId || truth === null || (oneWay && (comparison !== COMPARISON.more || !truth))) {
    return null;
  }
  const slots: Record<string, string> = {
    ...anchorSlots(anchor, comparison),
    measure: measure.label,
    measureValue: formatMeasureValue(measure.kind, measure.value),
    measureYears: yearsText(measure.value),
    unit: measure.unit,
    ...(n === null ? {} : { n: String(n) }),
  };
  const finding: Finding = {
    checkId,
    topic: measure.topic,
    trackNumbers: measure.trackNumbers,
    trackIsrcs: measure.trackIsrcs,
    answer: swipeAnswer(truth),
    slots,
    difficulty: DIFFICULTY.obvious,
    anchorId: anchor.id,
    anchorWorld: anchor.world,
    usedFacts: [MEASURE_FACT[measure.unit]],
  };

  return finding;
}
