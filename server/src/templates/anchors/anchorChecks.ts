import type { Check, CheckContext, Finding, Rng } from '../../types/templates.types';
import { ANCHOR_KIND, COMPARISON } from '../../consts/anchor.consts';
import type { Anchor, Comparison, Measure } from '../../types/anchor.types';
import { playlistRanges, usableMeasure } from './anchorRange';
import { anchorWhich, anchorWhichMany } from './anchorChoiceChecks';
import { compareToAnchor } from './compareToAnchor';
import { measuresFor } from './measuresOf';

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
  return ctx.anchors.flatMap((anchor) => {
    if (anchor.kind === ANCHOR_KIND.fact) {
      return [];
    }
    const measures = measuresFor(ctx, anchor);
    const ranges = playlistRanges(measures);
    const pairs: [Measure, Comparison][] = measures
      .filter(
        (measure) =>
          measure.kind === anchor.kind && usableMeasure(anchor, measure, ctx.tracks, ranges),
      )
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

export const ANCHOR_CHECKS: readonly Check[] = [anchorSwipes, anchorWhich, anchorWhichMany];
