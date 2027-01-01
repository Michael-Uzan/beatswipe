import { TOPIC } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { CHECK_ID } from '../../consts/templates.consts';
import type {
  CardAnswer,
  CheckContext,
  CheckId,
  Finding,
  QuizTrack,
  Rng,
} from '../../types/templates.types';
import { blankLines, candidateWords, chorusWords, showLines } from './chorus.utils';
import { titlesSungIn } from './chorusTitle.utils';
import { shownTracks, singleAnswer, songFinding, swipeAnswer, trackLabel } from './checks.utils';
import { isSameWord, wrongWords } from './wrongWords.utils';

export interface ChorusTrack extends QuizTrack {
  chorus: string[];
}

export function chorusTracks(tracks: QuizTrack[]): ChorusTrack[] {
  return tracks.filter(
    (track): track is ChorusTrack => track.chorus !== null && track.chorus.length > 0,
  );
}

export function lyricFinding(
  checkId: CheckId,
  tracks: QuizTrack[],
  answer: CardAnswer,
  slots: Record<string, string>,
): Finding {
  return songFinding({ checkId, topic: TOPIC.lyrics, tracks, answer, slots, usedFacts: [] });
}

export function whichChorus(ctx: CheckContext): Finding[] {
  const choral = chorusTracks(ctx.tracks);
  const sungIn = titlesSungIn(choral);
  const singsTitleOf = (owner: ChorusTrack, song: ChorusTrack) =>
    sungIn.get(owner)?.has(song) ?? false;

  return choral.flatMap((track) => {
    const chorus = showLines(track.chorus);
    const others = choral.filter((other) => showLines(other.chorus) !== chorus);
    const wrong = others.filter((other) => !singsTitleOf(track, other));
    const answer = singsTitleOf(track, track)
      ? null
      : singleAnswer(trackLabel(track), wrong.map(trackLabel), ctx.rng);
    const single = answer
      ? [
          lyricFinding(CHECK_ID.whichChorus, shownTracks([track, ...wrong], answer), answer, {
            chorus,
          }),
        ]
      : [];
    const trueSwipe = singsTitleOf(track, track)
      ? []
      : [
          lyricFinding(CHECK_ID.whichChorus, [track], swipeAnswer(true), {
            track: trackLabel(track),
            chorus,
            owner: trackLabel(track),
          }),
        ];
    // The reveal names the swapped chorus's owner, so neither title may be in it.
    const swappable = others.filter(
      (other) => !singsTitleOf(other, other) && !singsTitleOf(other, track),
    );
    const swapped = swappable.length > 0 ? ctx.rng.pick(swappable) : null;
    const falseSwipe = swapped
      ? [
          lyricFinding(CHECK_ID.whichChorus, [track, swapped], swipeAnswer(false), {
            track: trackLabel(track),
            chorus: showLines(swapped.chorus),
            owner: trackLabel(swapped),
          }),
        ]
      : [];

    return [...trueSwipe, ...falseSwipe, ...single];
  });
}

// Wrong words come from other choruses and never appear anywhere in the shown lines.
function blankAnswer(
  word: string,
  shown: ChorusTrack[],
  choral: ChorusTrack[],
  rng: Rng,
): CardAnswer | null {
  const shownWords = new Set(shown.flatMap((track) => chorusWords(track.chorus)));
  const pool = choral
    .filter((track) => !shown.includes(track))
    .flatMap((track) => candidateWords(track.chorus));
  const unseen = [...new Set(pool)].filter((other) => !shownWords.has(other));

  return singleAnswer(word, wrongWords(word, unseen, rng), rng);
}

function titleGivesAway(track: ChorusTrack, word: string): boolean {
  return chorusWords([track.title, track.label]).some((other) => isSameWord(other, word));
}

export function fillBlank(ctx: CheckContext): Finding[] {
  const choral = chorusTracks(ctx.tracks);

  return choral.flatMap((track) => {
    const candidates = candidateWords(track.chorus).filter((word) => !titleGivesAway(track, word));
    if (candidates.length === 0) {
      return [];
    }
    const word = ctx.rng.pick(candidates);
    const answer = blankAnswer(word, [track], choral, ctx.rng);
    const slots = { track: trackLabel(track), blanked: blankLines(track.chorus, word) };

    return answer ? [lyricFinding(CHECK_ID.fillBlank, [track], answer, slots)] : [];
  });
}

// Words that 2+ choruses share, each with the songs whose title doesn't give the word away.
function sharedWords(choral: ChorusTrack[]): [string, ChorusTrack[]][] {
  const byWord = new Map<string, ChorusTrack[]>();
  for (const track of choral) {
    for (const word of candidateWords(track.chorus)) {
      if (!titleGivesAway(track, word)) {
        byWord.set(word, [...(byWord.get(word) ?? []), track]);
      }
    }
  }

  return [...byWord.entries()].filter(([, tracks]) => tracks.length >= 2);
}

export function sharedBlank(ctx: CheckContext): Finding[] {
  const choral = chorusTracks(ctx.tracks);

  return ctx.rng
    .shuffle(sharedWords(choral))
    .slice(0, TEMPLATES.maxPairsPerCheck)
    .flatMap(([word, tracks]) => {
      const shown = ctx.rng
        .shuffle(tracks)
        .slice(0, TEMPLATES.lyrics.sharedBlankMaxChoruses)
        .sort((first, second) => first.number - second.number);
      const answer = blankAnswer(word, shown, choral, ctx.rng);
      if (!answer) {
        return [];
      }
      const choruses = shown
        .map((track) => `${trackLabel(track)}: "${blankLines(track.chorus, word)}"`)
        .join('\n');
      const finding = lyricFinding(CHECK_ID.sharedBlank, shown, answer, { choruses });

      return [{ ...finding, subject: word }];
    });
}
