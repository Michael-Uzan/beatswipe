import { TOPIC } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { CHECK_ID } from '../../consts/templates.consts';
import type {
  CardAnswer,
  CheckContext,
  CheckId,
  Finding,
  QuizTrack,
} from '../../types/templates.types';
import { blankLines, candidateWords, chorusWords, showLines } from './chorus.utils';
import { shownTracks, singleAnswer, songFinding, swipeAnswer, trackLabel } from './checks.utils';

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

  return choral.flatMap((track) => {
    const chorus = showLines(track.chorus);
    const others = choral.filter((other) => showLines(other.chorus) !== chorus);
    const answer = singleAnswer(trackLabel(track), others.map(trackLabel), ctx.rng);
    const single = answer
      ? [
          lyricFinding(CHECK_ID.whichChorus, shownTracks([track, ...others], answer), answer, {
            chorus,
          }),
        ]
      : [];
    const trueSwipe = lyricFinding(CHECK_ID.whichChorus, [track], swipeAnswer(true), {
      track: trackLabel(track),
      chorus,
      owner: trackLabel(track),
    });
    const swapped = others.length > 0 ? ctx.rng.pick(others) : null;
    const falseSwipe = swapped
      ? [
          lyricFinding(CHECK_ID.whichChorus, [track, swapped], swipeAnswer(false), {
            track: trackLabel(track),
            chorus: showLines(swapped.chorus),
            owner: trackLabel(swapped),
          }),
        ]
      : [];

    return [trueSwipe, ...falseSwipe, ...single];
  });
}

// Wrong words come from other choruses and never appear anywhere in the shown lines.
function distractorWords(shown: ChorusTrack[], choral: ChorusTrack[], answer: string): string[] {
  const shownWords = new Set(shown.flatMap((track) => chorusWords(track.chorus)));
  const pool = choral
    .filter((track) => !shown.includes(track))
    .flatMap((track) => candidateWords(track.chorus));

  return [...new Set(pool)].filter((word) => word !== answer && !shownWords.has(word));
}

export function fillBlank(ctx: CheckContext): Finding[] {
  const choral = chorusTracks(ctx.tracks);

  return choral.flatMap((track) => {
    const candidates = candidateWords(track.chorus);
    if (candidates.length === 0) {
      return [];
    }
    const word = ctx.rng.pick(candidates);
    const answer = singleAnswer(word, distractorWords([track], choral, word), ctx.rng);
    const slots = { track: trackLabel(track), blanked: blankLines(track.chorus, word) };

    return answer ? [lyricFinding(CHECK_ID.fillBlank, [track], answer, slots)] : [];
  });
}

export function sharedBlank(ctx: CheckContext): Finding[] {
  const choral = chorusTracks(ctx.tracks);
  const byWord = new Map<string, ChorusTrack[]>();
  for (const track of choral) {
    for (const word of candidateWords(track.chorus)) {
      byWord.set(word, [...(byWord.get(word) ?? []), track]);
    }
  }
  const shared = [...byWord.entries()].filter(([, tracks]) => tracks.length >= 2);

  return ctx.rng
    .shuffle(shared)
    .slice(0, TEMPLATES.maxPairsPerCheck)
    .flatMap(([word, tracks]) => {
      const shown = tracks.slice(0, TEMPLATES.lyrics.sharedBlankMaxChoruses);
      const answer = singleAnswer(word, distractorWords(shown, choral, word), ctx.rng);
      const choruses = shown
        .map((track) => `${trackLabel(track)}: "${blankLines(track.chorus, word)}"`)
        .join('\n');

      return answer ? [lyricFinding(CHECK_ID.sharedBlank, shown, answer, { choruses })] : [];
    });
}
