import { TOPIC } from '@beatswipe/shared';

import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import type { CheckContext, Finding, QuizTrack } from '../../types/templates.types';
import { splitArtistCredit } from '../../utils/artist.utils';
import { baseTitle, normalizeForCompare } from '../../utils/text.utils';
import { pairsWhere, singleAnswer, songFinding, swipeAnswer, trackLabel } from './checks.utils';

function mainArtist(track: QuizTrack): string {
  const [, first] = splitArtistCredit(track.artist);

  return normalizeForCompare(first ?? track.artist);
}

// Same album name AND same main artist: two bands' "Greatest Hits" are different albums.
function onSameAlbum(a: QuizTrack, b: QuizTrack): boolean {
  const album = baseTitle(a.album);

  return album !== '' && album === baseTitle(b.album) && mainArtist(a) === mainArtist(b);
}

// One-way: songs appear on many albums, so "not the same album" is never claimed.
export function sameAlbum(ctx: CheckContext): Finding[] {
  return pairsWhere(ctx.tracks, onSameAlbum, ctx.rng).map(([a, b]) =>
    songFinding({
      checkId: CHECK_ID.sameAlbum,
      topic: TOPIC.songStats,
      tracks: [a, b],
      answer: swipeAnswer(true),
      slots: { trackA: trackLabel(a), trackB: trackLabel(b), album: a.album },
      usedFacts: [FACT_KEY.album],
    }),
  );
}

export function titleTrack(ctx: CheckContext): Finding[] {
  return ctx.tracks
    .filter(
      (track) => baseTitle(track.title) !== '' && baseTitle(track.title) === baseTitle(track.album),
    )
    .map((track) =>
      songFinding({
        checkId: CHECK_ID.titleTrack,
        topic: TOPIC.songStats,
        tracks: [track],
        answer: swipeAnswer(true),
        slots: { track: trackLabel(track), album: track.album },
        usedFacts: [FACT_KEY.album],
      }),
    );
}

export function artistMost(ctx: CheckContext): Finding[] {
  const byArtist = new Map<string, QuizTrack[]>();
  for (const track of ctx.tracks) {
    byArtist.set(mainArtist(track), [...(byArtist.get(mainArtist(track)) ?? []), track]);
  }
  const ranked = [...byArtist.values()].sort((a, b) => b.length - a.length);
  const [top, runnerUp] = ranked;
  if (!top || top.length < 2 || runnerUp?.length === top.length) {
    return [];
  }
  // Display the plainest credit, e.g. "Ann" rather than "Ann feat. Bo".
  const nameOf = (tracks: QuizTrack[]): string =>
    [...tracks].sort((a, b) => a.artist.length - b.artist.length)[0]?.artist ?? '';
  const answer = singleAnswer(nameOf(top), ranked.slice(1).map(nameOf), ctx.rng);
  if (!answer) {
    return [];
  }
  const finding = songFinding({
    checkId: CHECK_ID.artistMost,
    topic: TOPIC.songStats,
    tracks: top,
    answer,
    slots: { count: String(top.length) },
    usedFacts: [],
  });

  return [finding];
}
