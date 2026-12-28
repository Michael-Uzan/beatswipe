import { TOPIC } from '@beatswipe/shared';

import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import type {
  CardAnswer,
  CheckContext,
  CheckId,
  Finding,
  QuizTrack,
} from '../../types/templates.types';
import { splitArtistCredit } from '../../utils/artist.utils';
import { baseTitle, normalizeForCompare } from '../../utils/text.utils';
import {
  quotedTitle,
  shownTracks,
  singleAnswer,
  songFinding,
  swipeAnswer,
  trackLabel,
} from './checks.utils';

interface BasedOnTrack extends QuizTrack {
  basedOn: string[];
}

function coverFinding(
  checkId: CheckId,
  tracks: QuizTrack[],
  answer: CardAnswer,
  slots: Record<string, string>,
): Finding {
  return songFinding({
    checkId,
    topic: TOPIC.coversSamples,
    tracks,
    answer,
    slots,
    usedFacts: [FACT_KEY.basedOn],
  });
}

// One-way: "not a cover" in MusicBrainz may just mean nobody linked the original.
export function isCover(ctx: CheckContext): Finding[] {
  return ctx.tracks
    .filter((track) => track.isCover === true)
    .map((track) =>
      coverFinding(CHECK_ID.isCover, [track], swipeAnswer(true), { track: trackLabel(track) }),
    );
}

// Safe wrong answer: not a cover and the performer is among its own writers.
function isStrongOriginal(track: QuizTrack): boolean {
  const performers = splitArtistCredit(track.artist).map(normalizeForCompare);
  const writers = (track.writers ?? []).map(normalizeForCompare);

  return track.isCover === false && writers.some((writer) => performers.includes(writer));
}

export function whichIsCover(ctx: CheckContext): Finding[] {
  const originals = ctx.tracks.filter(isStrongOriginal);

  return ctx.tracks
    .filter((track) => track.isCover === true)
    .flatMap((track) => {
      const answer = singleAnswer(trackLabel(track), originals.map(trackLabel), ctx.rng);

      return answer
        ? [
            coverFinding(
              CHECK_ID.whichIsCover,
              shownTracks([track, ...originals], answer),
              answer,
              {},
            ),
          ]
        : [];
    });
}

function uniqueByNormalized(titles: string[]): string[] {
  const seen = new Set<string>();

  return titles.filter((title) => {
    const key = normalizeForCompare(title);
    const fresh = key !== '' && !seen.has(key);
    seen.add(key);

    return fresh;
  });
}

// Wrong originals are real titles from this playlist, never another version of the card's own song.
function otherTitles(track: BasedOnTrack, ctx: CheckContext): string[] {
  const own = new Set([...track.basedOn, track.title].map(baseTitle));
  const pool = ctx.tracks.flatMap((other) => [
    other.title,
    ...(other === track ? [] : (other.basedOn ?? [])),
  ]);
  const quoted = pool.map(quotedTitle).filter((title) => !own.has(baseTitle(title)));

  return ctx.rng.shuffle(uniqueByNormalized(quoted));
}

export function basedOn(ctx: CheckContext): Finding[] {
  const tracks = ctx.tracks.filter(
    (track): track is BasedOnTrack => (track.basedOn ?? []).length > 0,
  );

  return tracks.flatMap((track) => {
    const original = quotedTitle(track.basedOn[0] ?? '');
    const wrong = otherTitles(track, ctx);
    const slotsFor = (title: string): Record<string, string> => ({
      track: trackLabel(track),
      original: title,
    });
    const trueSwipe = coverFinding(
      CHECK_ID.basedOn,
      [track],
      swipeAnswer(true),
      slotsFor(original),
    );
    const falseSwipe = wrong[0]
      ? [coverFinding(CHECK_ID.basedOn, [track], swipeAnswer(false), slotsFor(wrong[0]))]
      : [];
    const answer = singleAnswer(original, wrong, ctx.rng);
    const single = answer
      ? [coverFinding(CHECK_ID.basedOn, [track], answer, { track: trackLabel(track) })]
      : [];

    return [trueSwipe, ...falseSwipe, ...single];
  });
}
