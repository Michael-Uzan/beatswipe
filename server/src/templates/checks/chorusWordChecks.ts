import { TEMPLATES } from '../../config/templates.config';
import { NO_MATCHES, WORD_LIST } from '../../consts/lyrics.consts';
import { CHECK_ID } from '../../consts/templates.consts';
import type { CheckContext, Finding } from '../../types/templates.types';
import { chorusWords, countWord, showLines } from './chorus.utils';
import type { ChorusTrack } from './chorusChecks';
import { chorusTracks, lyricFinding } from './chorusChecks';
import { multiAnswer, shownTracks, singleAnswer, swipeAnswer, trackLabel } from './checks.utils';

function mentionsAny(track: ChorusTrack, words: readonly string[]): boolean {
  return chorusWords(track.chorus).some((word) => words.includes(word));
}

// The reveal names what was found, so a "no" is checkable too.
function matchesLabel(track: ChorusTrack, words: readonly string[]): string {
  const found = [...new Set(chorusWords(track.chorus).filter((word) => words.includes(word)))];

  return found.length > 0 ? found.join(', ') : NO_MATCHES;
}

// Judged on the stored lines only; the chorus slot lets wording show exactly those lines.
export function wordListMention(ctx: CheckContext): Finding[] {
  const choral = chorusTracks(ctx.tracks);

  return Object.values(WORD_LIST).flatMap(({ label, words }) => {
    const swipes = choral.map((track) =>
      lyricFinding(CHECK_ID.wordListMention, [track], swipeAnswer(mentionsAny(track, words)), {
        track: trackLabel(track),
        chorus: showLines(track.chorus),
        list: label,
        matches: matchesLabel(track, words),
      }),
    );
    const mentioning = ctx.rng.shuffle(choral.filter((track) => mentionsAny(track, words)));
    const correct = mentioning.slice(0, TEMPLATES.lyrics.multiCorrect);
    const silent = choral.filter((track) => !mentionsAny(track, words));
    const answer = multiAnswer(correct.map(trackLabel), silent.map(trackLabel), ctx.rng);
    const multi = answer
      ? [
          lyricFinding(
            CHECK_ID.wordListMention,
            shownTracks([...correct, ...silent], answer),
            answer,
            { list: label },
          ),
        ]
      : [];

    return [...swipes, ...multi];
  });
}

export function fewWords(ctx: CheckContext): Finding[] {
  const { fewWordsBelow, fewWordsSkip } = TEMPLATES.lyrics;

  return chorusTracks(ctx.tracks).flatMap((track) => {
    const distinct = new Set(chorusWords(track.chorus)).size;
    if (distinct >= fewWordsSkip.min && distinct <= fewWordsSkip.max) {
      return [];
    }
    const slots = {
      track: trackLabel(track),
      chorus: showLines(track.chorus),
      words: String(fewWordsBelow),
    };

    return [lyricFinding(CHECK_ID.fewWords, [track], swipeAnswer(distinct < fewWordsBelow), slots)];
  });
}

export function mostLove(ctx: CheckContext): Finding[] {
  const { countedWord, countedWordMin } = TEMPLATES.lyrics;
  const counted = chorusTracks(ctx.tracks)
    .map((track) => ({ track, count: countWord(track.chorus, countedWord) }))
    .sort((a, b) => b.count - a.count);
  const [top, runnerUp] = counted;
  if (!top || top.count < countedWordMin || runnerUp?.count === top.count) {
    return [];
  }
  const others = counted.slice(1).map((item) => item.track);
  const answer = singleAnswer(trackLabel(top.track), others.map(trackLabel), ctx.rng);
  const slots = { word: countedWord, count: String(top.count) };

  return answer
    ? [lyricFinding(CHECK_ID.mostLove, shownTracks([top.track, ...others], answer), answer, slots)]
    : [];
}
