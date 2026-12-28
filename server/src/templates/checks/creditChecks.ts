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
import { pairsWhere, songFinding, swipeAnswer, trackLabel } from './checks.utils';

// All one-way: MusicBrainz credit lists are trustworthy when present, not complete.
export interface CreditedTrack extends QuizTrack {
  writers: string[];
}

export function credited(tracks: QuizTrack[]): CreditedTrack[] {
  return tracks.filter(
    (track): track is CreditedTrack => track.writers !== null && track.writers.length > 0,
  );
}

export function creditFinding(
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

export function performerNames(track: QuizTrack): string[] {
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
export function sharedName(first: string[] | null, second: string[] | null): string | null {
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
