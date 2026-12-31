import { DYK_TIER, LABEL_TITLE, SUBJECT_SWAP } from '../../consts/arrange.consts';
import { NO_SUBJECT_START } from '../../consts/didYouKnow.consts';
import { FACT_KEY } from '../../consts/templates.consts';
import type { Anchor } from '../../types/anchor.types';
import type { ArrangeContext, DykCandidate } from '../../types/arrange.types';
import type { Finding, QuizTrack, Rng } from '../../types/templates.types';
import { unquoted } from '../../utils/text.utils';
import { quotedTitle } from '../../templates/checks/checks.utils';
import { ARRANGE_WORDING, CHECK_DID_YOU_KNOW } from './arrange.wording.consts';
import { factsOnTracks, makeCandidate, phrase, spoilerTouches, uniqueFacts } from './arrange.utils';
import { chorusLines } from './chorusLine';
import { funMaths } from './funMaths';
import { playlistLinks } from './playlistLinks';

// Cards call a song by its short title ("Zombie"), not the stored "Zombie (Remastered 2017)".
function shortTitle(track: QuizTrack): string {
  const quoted = LABEL_TITLE.exec(track.label)?.[1];

  return quoted || unquoted(track.title);
}

function namesSong(sentence: string, track: QuizTrack): boolean {
  const lower = sentence.toLowerCase();

  return (
    lower.includes(shortTitle(track).toLowerCase()) || lower.includes(track.artist.toLowerCase())
  );
}

// Null when the sentence can't stand alone: no song named, no subject to swap.
function selfContained(sentence: string, track: QuizTrack): string | null {
  if (SUBJECT_SWAP.test(sentence)) {
    return sentence.replace(SUBJECT_SWAP, `${track.label} `);
  }

  return namesSong(sentence, track) && !NO_SUBJECT_START.test(sentence) ? sentence : null;
}

function anchorCandidates(finding: Finding, anchors: Anchor[]): DykCandidate[] {
  const own = anchors.find((anchor) => anchor.id === finding.anchorId);

  return own
    ? [
        makeCandidate(DYK_TIER.anchor, own.didYouKnow, [], {
          sourceUrl: own.sources[0]?.url ?? null,
        }),
      ]
    : [];
}

function checkCandidates(finding: Finding): DykCandidate[] {
  const fact = CHECK_DID_YOU_KNOW[finding.checkId];

  return fact ? [makeCandidate(DYK_TIER.anchor, fact.text, [], { sourceUrl: fact.sourceUrl })] : [];
}

function wikiCandidates(track: QuizTrack, cardNumbers: number[]): DykCandidate[] {
  const { wiki } = track;

  return (wiki?.facts ?? []).flatMap((fact) => {
    const text = selfContained(fact, track);

    return text
      ? [
          makeCandidate(DYK_TIER.wiki, text, spoilerTouches(text, cardNumbers), {
            sourceUrl: wiki?.url,
          }),
        ]
      : [];
  });
}

function originalCandidate(track: QuizTrack, cardNumbers: number[], rng: Rng): DykCandidate[] {
  const original = track.basedOn?.[0];
  if (!original) {
    return [];
  }
  const text = phrase(
    ARRANGE_WORDING.basedOn,
    { label: track.label, original: quotedTitle(original) },
    rng,
  );
  const touches = uniqueFacts([
    ...factsOnTracks([track.number], [FACT_KEY.basedOn]),
    ...spoilerTouches(text, cardNumbers),
  ]);

  return [makeCandidate(DYK_TIER.original, text, touches)];
}

// Tiers 1–6, best first. The arranger drops what is seen or spoils another card.
export function candidatesFor(
  finding: Finding,
  ctx: ArrangeContext,
  otherCards: number[][] = [],
): DykCandidate[] {
  const { tracks, anchors, rng } = ctx;
  const own = finding.trackNumbers.flatMap(
    (number) => tracks.find((track) => track.number === number) ?? [],
  );
  const numbers = own.map((track) => track.number);

  return [
    ...anchorCandidates(finding, anchors),
    ...checkCandidates(finding),
    ...own.flatMap((track) => wikiCandidates(track, numbers)),
    ...own.flatMap((track) => originalCandidate(track, numbers, rng)),
    ...playlistLinks(own, tracks, rng, [...otherCards, numbers]),
    ...funMaths(own, ctx),
    ...chorusLines(own, rng),
  ];
}
