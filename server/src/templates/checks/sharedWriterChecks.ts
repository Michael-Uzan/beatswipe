import { CHECK_ID } from '../../consts/templates.consts';
import type { CheckContext, Finding } from '../../types/templates.types';
import { normalizeForCompare } from '../../utils/text.utils';
import { SHARED_WRITER_LINE } from '../wording/credits.wording.consts';
import { fillSlots } from '../render/fillSlots';
import { multiAnswer, pairsWhere, shownTracks, swipeAnswer, trackLabel } from './checks.utils';
import {
  type CreditedTrack,
  credited,
  creditFinding,
  performerNames,
  sharedName,
} from './creditChecks';

// Wrong options share no listed writer with anything else shown (accepted risk: lists may be incomplete).
function strangers(pair: CreditedTrack[], pool: CreditedTrack[]): CreditedTrack[] {
  const chosen: CreditedTrack[] = [];
  for (const track of pool) {
    const shown = [...pair, ...chosen];
    if (
      !shown.includes(track) &&
      shown.every((other) => sharedName(track.writers, other.writers) === null)
    ) {
      chosen.push(track);
    }
  }

  return chosen;
}

function sharedNames(first: CreditedTrack, second: CreditedTrack): string[] {
  const others = new Set(second.writers.map(normalizeForCompare));

  return first.writers.filter((name) => others.has(normalizeForCompare(name)));
}

// "A, B and C"
function joinNames(names: string[]): string {
  const last = names[names.length - 1] ?? '';

  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${last}` : last;
}

// The singer comes first when they are among the shared writers.
function creditLine(first: CreditedTrack, second: CreditedTrack): string {
  const shared = sharedNames(first, second);
  const singers = new Set([...performerNames(first), ...performerNames(second)]);
  const singer = shared.find((name) => singers.has(normalizeForCompare(name)));
  const others = shared.filter((name) => name !== singer);
  if (singer === undefined) {
    const line = others.length > 1 ? SHARED_WRITER_LINE.many : SHARED_WRITER_LINE.one;

    return fillSlots(line, { names: joinNames(others) });
  }
  const line = others.length > 0 ? SHARED_WRITER_LINE.singerWith : SHARED_WRITER_LINE.singerAlone;

  return fillSlots(line, { singer, names: joinNames(others) });
}

export function sharedWriter(ctx: CheckContext): Finding[] {
  const tracks = credited(ctx.tracks);
  const pairs = pairsWhere(tracks, (a, b) => sharedName(a.writers, b.writers) !== null, ctx.rng);

  return pairs.flatMap(([a, b]) => {
    const slots = {
      trackA: trackLabel(a),
      trackB: trackLabel(b),
      credit: creditLine(a, b),
    };
    const swipe = creditFinding(CHECK_ID.sharedWriter, [a, b], swipeAnswer(true), slots);
    const wrong = strangers([a, b], ctx.rng.shuffle(tracks));
    const answer = multiAnswer([a, b].map(trackLabel), wrong.map(trackLabel), ctx.rng);
    const multi = answer
      ? [
          creditFinding(CHECK_ID.sharedWriter, shownTracks([a, b, ...wrong], answer), answer, {
            credit: slots.credit,
          }),
        ]
      : [];

    return [swipe, ...multi];
  });
}
