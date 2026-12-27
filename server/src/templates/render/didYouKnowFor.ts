import { FACT_SPOILERS, FALLBACK_DID_YOU_KNOW, TOPIC_WORLDS } from '../../consts/didYouKnow.consts';
import { FACT_KEY } from '../../consts/templates.consts';
import type { Anchor } from '../../types/anchor.types';
import type { DidYouKnow, Finding, QuizTrack, Rng } from '../../types/templates.types';
import { SONG_FACT_WORDING } from '../wording/didYouKnow.wording.consts';
import { fillSlots } from './fillSlots';

function fromAnchor(anchor: Anchor): DidYouKnow {
  const fact: DidYouKnow = { text: anchor.didYouKnow, sourceUrl: anchor.sources[0]?.url ?? null };

  return fact;
}

function spoils(text: string, finding: Finding): boolean {
  return finding.usedFacts.some((key) => FACT_SPOILERS[key]?.test(text) ?? false);
}

function wikiFact(
  track: QuizTrack,
  finding: Finding,
  seen: ReadonlySet<string>,
): DidYouKnow | null {
  const text = track.wiki?.facts.find((fact) => !seen.has(fact) && !spoils(fact, finding));

  return track.wiki && text ? { text, sourceUrl: track.wiki.url } : null;
}

function originalFact(
  track: QuizTrack,
  finding: Finding,
  seen: ReadonlySet<string>,
): DidYouKnow | null {
  const original = track.basedOn?.[0];
  if (!original || finding.usedFacts.includes(FACT_KEY.basedOn)) {
    return null;
  }
  const label = track.label.charAt(0).toUpperCase() + track.label.slice(1);
  const text = fillSlots(SONG_FACT_WORDING.basedOn, { Label: label, basedOn: original });

  return seen.has(text) ? null : { text, sourceUrl: null };
}

// Facts close to the card's topic first, then any unseen one, so a quiz never repeats itself.
function libraryFact(
  finding: Finding,
  anchors: Anchor[],
  rng: Rng,
  seen: ReadonlySet<string>,
): DidYouKnow {
  const unseen = anchors.filter((anchor) => !seen.has(anchor.didYouKnow));
  const worlds = TOPIC_WORLDS[finding.topic] ?? [];
  const nearTopic = unseen.filter((anchor) => worlds.includes(anchor.world));
  const pool = nearTopic.length > 0 ? nearTopic : unseen;

  return pool.length > 0 ? fromAnchor(rng.pick(pool)) : { ...FALLBACK_DID_YOU_KNOW };
}

// Own anchor → the song's Wikipedia hook → a cover's original → a library fact (spec §13).
export function didYouKnowFor(
  finding: Finding,
  tracks: QuizTrack[],
  anchors: Anchor[],
  rng: Rng,
  seen: ReadonlySet<string> = new Set(),
): DidYouKnow {
  const ownAnchor = anchors.find((anchor) => anchor.id === finding.anchorId);
  if (ownAnchor) {
    return fromAnchor(ownAnchor);
  }
  const own = finding.trackNumbers.flatMap(
    (number) => tracks.find((track) => track.number === number) ?? [],
  );
  const fromSong =
    own.map((track) => wikiFact(track, finding, seen)).find(Boolean) ??
    own.map((track) => originalFact(track, finding, seen)).find(Boolean);

  return fromSong ?? libraryFact(finding, anchors, rng, seen);
}
