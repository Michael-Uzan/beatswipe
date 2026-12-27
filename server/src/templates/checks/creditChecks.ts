import { TOPIC } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import type {
  CardAnswer,
  CheckContext,
  CheckId,
  FactKey,
  Finding,
  QuizTrack,
} from '../../types/templates.types';
import { splitArtistCredit } from '../../utils/artist.utils';
import { normalizeForCompare } from '../../utils/text.utils';
import {
  multiAnswer,
  pairsWhere,
  shownTracks,
  songFinding,
  swipeAnswer,
  trackLabel,
} from './checks.utils';

// All one-way: MusicBrainz credit lists are trustworthy when present, not complete.
interface CreditedTrack extends QuizTrack {
  writers: string[];
}

function credited(tracks: QuizTrack[]): CreditedTrack[] {
  return tracks.filter(
    (track): track is CreditedTrack => track.writers !== null && track.writers.length > 0,
  );
}

function creditFinding(
  checkId: CheckId,
  tracks: QuizTrack[],
  answer: CardAnswer,
  slots: Record<string, string>,
  usedFacts: FactKey[] = [FACT_KEY.writers],
): Finding {
  return songFinding({ checkId, topic: TOPIC.artistsCredits, tracks, answer, slots, usedFacts });
}

function writerCountCheck(ctx: CheckContext, checkId: CheckId, atLeast: number): Finding[] {
  return credited(ctx.tracks)
    .filter((track) => track.writers.length >= atLeast)
    .map((track) =>
      creditFinding(checkId, [track], swipeAnswer(true), {
        track: trackLabel(track),
        writers: String(track.writers.length),
        atLeast: String(atLeast),
      }),
    );
}

export function manyWriters(ctx: CheckContext): Finding[] {
  return writerCountCheck(ctx, CHECK_ID.manyWriters, TEMPLATES.credits.manyWriters);
}

export function footballTeamWriters(ctx: CheckContext): Finding[] {
  const players = TEMPLATES.credits.footballTeamPlayers;

  return writerCountCheck(ctx, CHECK_ID.footballTeamWriters, players + 1).map((finding) => ({
    ...finding,
    slots: { ...finding.slots, players: String(players) },
  }));
}

function performerNames(track: QuizTrack): string[] {
  return splitArtistCredit(track.artist).map(normalizeForCompare);
}

export function wroteAlone(ctx: CheckContext): Finding[] {
  return credited(ctx.tracks)
    .filter((track) => {
      const [writer] = track.writers;

      return (
        track.writers.length === 1 &&
        performerNames(track).includes(normalizeForCompare(writer ?? ''))
      );
    })
    .map((track) =>
      creditFinding(CHECK_ID.wroteAlone, [track], swipeAnswer(true), { track: trackLabel(track) }),
    );
}

// First name the two lists share (original spelling from the first list), or null.
function sharedName(first: string[] | null, second: string[] | null): string | null {
  const others = new Set((second ?? []).map(normalizeForCompare));

  return (first ?? []).find((name) => others.has(normalizeForCompare(name))) ?? null;
}

export function sameProducer(ctx: CheckContext): Finding[] {
  const pairs = pairsWhere(
    ctx.tracks,
    (a, b) => sharedName(a.producers, b.producers) !== null,
    ctx.rng,
  );

  return pairs.map(([a, b]) =>
    creditFinding(
      CHECK_ID.sameProducer,
      [a, b],
      swipeAnswer(true),
      {
        trackA: trackLabel(a),
        trackB: trackLabel(b),
        producer: sharedName(a.producers, b.producers) ?? '',
      },
      [],
    ),
  );
}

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

export function sharedWriter(ctx: CheckContext): Finding[] {
  const tracks = credited(ctx.tracks);
  const pairs = pairsWhere(tracks, (a, b) => sharedName(a.writers, b.writers) !== null, ctx.rng);

  return pairs.flatMap(([a, b]) => {
    const slots = {
      trackA: trackLabel(a),
      trackB: trackLabel(b),
      writer: sharedName(a.writers, b.writers) ?? '',
    };
    const swipe = creditFinding(CHECK_ID.sharedWriter, [a, b], swipeAnswer(true), slots);
    const wrong = strangers([a, b], ctx.rng.shuffle(tracks));
    const answer = multiAnswer([a, b].map(trackLabel), wrong.map(trackLabel), ctx.rng);
    const multi = answer
      ? [
          creditFinding(CHECK_ID.sharedWriter, shownTracks([a, b, ...wrong], answer), answer, {
            writer: slots.writer,
          }),
        ]
      : [];

    return [swipe, ...multi];
  });
}
