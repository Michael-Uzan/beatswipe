import { TEMPLATES } from '../../config/templates.config';
import { DYK_KIND, DYK_TIER } from '../../consts/arrange.consts';
import { FACT_KEY } from '../../consts/templates.consts';
import type { DykCandidate } from '../../types/arrange.types';
import type { FactKey, QuizTrack, Rng } from '../../types/templates.types';
import { ARRANGE_WORDING } from './arrange.wording.consts';
import { factsOnTracks, makeCandidate, phrase } from './arrange.utils';

interface Relation {
  fact: FactKey;
  kind: string;
  wording: readonly string[];
  // Slot value naming what they share, or null when they don't share it.
  shared: (a: QuizTrack, b: QuizTrack) => string | null;
  slot: string;
}

function whenEqual<T>(
  first: T | null,
  second: T | null,
  show: (value: T) => string,
): string | null {
  return first !== null && first === second ? show(first) : null;
}

const RELATIONS: Relation[] = [
  {
    fact: FACT_KEY.year,
    kind: DYK_KIND.linkYear,
    wording: ARRANGE_WORDING.sameYear,
    slot: 'year',
    shared: (a, b) => whenEqual(a.year, b.year, String),
  },
  {
    fact: FACT_KEY.album,
    kind: DYK_KIND.linkAlbum,
    wording: ARRANGE_WORDING.sameAlbum,
    slot: 'album',
    shared: (a, b) => whenEqual(a.album || null, b.album || null, String),
  },
  {
    fact: FACT_KEY.key,
    kind: DYK_KIND.linkKey,
    wording: ARRANGE_WORDING.sameKey,
    slot: 'key',
    shared: (a, b) =>
      a.key && b.key && a.key.tonic === b.key.tonic && a.key.mode === b.key.mode
        ? a.key.tonic
        : null,
  },
  {
    fact: FACT_KEY.artist,
    kind: DYK_KIND.linkArtist,
    wording: ARRANGE_WORDING.sameArtist,
    slot: 'artist',
    shared: (a, b) => whenEqual(a.artist || null, b.artist || null, String),
  },
];

// A link is rare when only a few playlist songs (the pair included) share the value.
function isRare(relation: Relation, a: QuizTrack, playlist: QuizTrack[]): boolean {
  const { linkMaxShare, linkMinCount } = TEMPLATES.arrange;
  const holders = playlist.filter((track) => relation.shared(a, track) !== null).length;

  return holders <= Math.max(linkMinCount, Math.floor(linkMaxShare * playlist.length));
}

function linkBetween(
  a: QuizTrack,
  b: QuizTrack,
  playlist: QuizTrack[],
  rng: Rng,
  shownTogether: number[][],
): DykCandidate[] {
  const alreadyPaired = shownTogether.some(
    (numbers) => numbers.includes(a.number) && numbers.includes(b.number),
  );
  if (alreadyPaired) {
    return [];
  }

  return RELATIONS.flatMap((relation) => {
    const shared = relation.shared(a, b);
    if (shared === null || !isRare(relation, a, playlist)) {
      return [];
    }
    const slots = { a: a.label, b: b.label, [relation.slot]: shared };
    const touches = factsOnTracks([a.number, b.number], [relation.fact]);

    const text = phrase(relation.wording, slots, rng);
    const seenKey = `${relation.fact}:${shared}`;

    return [
      makeCandidate(DYK_TIER.playlistLink, text, touches, { seenKey, kindKey: relation.kind }),
    ];
  });
}

// A true relation between a card song and another song in the playlist; each pair once.
// shownTogether: the songs of every other card; a pair they already show together is no link.
export function playlistLinks(
  cardTracks: QuizTrack[],
  playlist: QuizTrack[],
  rng: Rng,
  shownTogether: number[][] = [],
): DykCandidate[] {
  const done = new Set<string>();

  return cardTracks.flatMap((track) =>
    playlist.flatMap((other) => {
      const pair = [track.number, other.number].sort((a, b) => a - b).join('-');
      if (other.number === track.number || done.has(pair)) {
        return [];
      }
      done.add(pair);

      return linkBetween(track, other, playlist, rng, shownTogether);
    }),
  );
}
