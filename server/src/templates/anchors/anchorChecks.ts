import { CARD_FORMAT, TOPIC } from '@beatswipe/shared';

import { ANCHOR_KIND, COMPARISON, ONE_WAY_UNITS } from '../../consts/anchor.consts';
import { DIFFICULTY } from '../../consts/templates.consts';
import type { Anchor, Comparison, Measure } from '../../types/anchor.types';
import type { CardAnswer, Check, CheckContext, Finding, Rng } from '../../types/templates.types';
import { multiAnswer, singleAnswer } from '../checks/checks.utils';
import {
  ANCHOR_CHECK_ID,
  anchorSlots,
  compareToAnchor,
  formatMeasureValue,
} from './compareToAnchor';
import { measuresOf } from './measuresOf';

type ChoiceFormat = typeof CARD_FORMAT.single | typeof CARD_FORMAT.multi;

const MULTI_CORRECT = 2;

// The one comparison single/multi cards ask about ("Which songs are older than MTV?").
function mainComparison(anchor: Anchor): Comparison {
  if (anchor.range) {
    return COMPARISON.inside;
  }

  return anchor.kind === ANCHOR_KIND.year ? COMPARISON.before : COMPARISON.more;
}

function swipeComparisons(anchor: Anchor, rng: Rng): Comparison[] {
  if (anchor.range) {
    return [rng.pick([COMPARISON.inside, COMPARISON.outside])];
  }
  if (anchor.kind === ANCHOR_KIND.year) {
    return [rng.pick([COMPARISON.before, COMPARISON.after])];
  }
  const sized = [rng.pick([COMPARISON.more, COMPARISON.less])];

  return anchor.kind === ANCHOR_KIND.duration ? [...sized, COMPARISON.fitsTimes] : sized;
}

function anchorSwipes(ctx: CheckContext): Finding[] {
  const measures = measuresOf(ctx.tracks, ctx.currentYear);
  const trackLengths = measures.filter(
    (measure) => measure.perTrack && measure.kind === ANCHOR_KIND.duration,
  );

  return ctx.anchors.flatMap((anchor) => {
    // Fact anchors need no number: any song works as flavour ("In space, Track 1 would be silent").
    const pairs: [Measure, Comparison][] =
      anchor.kind === ANCHOR_KIND.fact
        ? trackLengths.map((measure) => [measure, COMPARISON.fact])
        : measures
            .filter((measure) => measure.kind === anchor.kind)
            .flatMap((measure) =>
              swipeComparisons(anchor, ctx.rng).map((comparison): [Measure, Comparison] => [
                measure,
                comparison,
              ]),
            );

    return pairs.flatMap(
      ([measure, comparison]) => compareToAnchor(measure, anchor, comparison) ?? [],
    );
  });
}

function trackGroups(measures: Measure[], anchor: Anchor): Measure[][] {
  const byUnit = new Map<string, Measure[]>();
  const usable = measures.filter(
    (item) => item.perTrack && item.kind === anchor.kind && !ONE_WAY_UNITS.includes(item.unit),
  );
  for (const measure of usable) {
    byUnit.set(measure.unit, [...(byUnit.get(measure.unit) ?? []), measure]);
  }

  return [...byUnit.values()];
}

function choiceFinding(
  anchor: Anchor,
  group: Measure[],
  answer: CardAnswer,
  comparison: Comparison,
): Finding {
  const labels =
    answer.format === CARD_FORMAT.swipe ? [] : answer.options.map((option) => option.label);
  const shown = group.filter((measure) => labels.includes(measure.label));
  // Real numbers for the reveal: "Track 1 ("X"): 4:12 · Track 3 ("Y"): 2:58".
  const values = shown
    .map((measure) => `${measure.label}: ${formatMeasureValue(measure.kind, measure.value)}`)
    .join(' · ');
  const finding: Finding = {
    checkId: ANCHOR_CHECK_ID[anchor.kind],
    topic: group[0]?.topic ?? TOPIC.songStats,
    trackNumbers: shown.flatMap((measure) => measure.trackNumbers),
    trackIsrcs: shown.flatMap((measure) => measure.trackIsrcs),
    answer,
    slots: { ...anchorSlots(anchor, comparison), unit: group[0]?.unit ?? '', values },
    difficulty: DIFFICULTY.obvious,
    anchorId: anchor.id,
    anchorWorld: anchor.world,
    usedFacts: [],
  };

  return finding;
}

function choiceAnswer(
  format: ChoiceFormat,
  correct: string[],
  wrong: string[],
  rng: Rng,
): CardAnswer | null {
  if (format === CARD_FORMAT.multi) {
    return multiAnswer(correct.slice(0, MULTI_CORRECT), wrong, rng);
  }

  return correct[0] === undefined ? null : singleAnswer(correct[0], wrong, rng);
}

// "Which song…" / "Which songs…": options are tracks that have the measure, each clear of the margin.
function anchorChoices(ctx: CheckContext, format: ChoiceFormat): Finding[] {
  const measures = measuresOf(ctx.tracks, ctx.currentYear);

  return ctx.anchors.flatMap((anchor) => {
    const comparison = mainComparison(anchor);

    return trackGroups(measures, anchor).flatMap((group) => {
      const judged = group.map((measure) => ({
        measure,
        finding: compareToAnchor(measure, anchor, comparison),
      }));
      const isTrue = (item: (typeof judged)[number]): boolean =>
        item.finding?.answer.format === CARD_FORMAT.swipe && item.finding.answer.truth;
      const correct = ctx.rng.shuffle(judged.filter(isTrue).map((item) => item.measure.label));
      const wrong = judged
        .filter((item) => item.finding && !isTrue(item))
        .map((item) => item.measure.label);
      const answer = choiceAnswer(format, correct, wrong, ctx.rng);

      return answer ? [choiceFinding(anchor, group, answer, comparison)] : [];
    });
  });
}

function anchorWhich(ctx: CheckContext): Finding[] {
  return anchorChoices(ctx, CARD_FORMAT.single);
}

function anchorWhichMany(ctx: CheckContext): Finding[] {
  return anchorChoices(ctx, CARD_FORMAT.multi);
}

export const ANCHOR_CHECKS: readonly Check[] = [anchorSwipes, anchorWhich, anchorWhichMany];
