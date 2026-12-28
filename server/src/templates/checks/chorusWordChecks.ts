import { TEMPLATES } from '../../config/templates.config';
import { NO_MATCHES, WORD_LIST } from '../../consts/lyrics.consts';
import { CHECK_ID } from '../../consts/templates.consts';
import type { CheckContext, Finding } from '../../types/templates.types';
import { chorusWords, showLines } from './chorus.utils';
import type { ChorusTrack } from './chorusChecks';
import { chorusTracks, lyricFinding } from './chorusChecks';
import { multiAnswer, shownTracks, swipeAnswer, trackLabel } from './checks.utils';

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
