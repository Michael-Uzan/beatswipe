import { WORD_LIST } from '../../consts/lyrics.consts';
import { CHECK_ID } from '../../consts/templates.consts';
import type { CheckContext, Finding } from '../../types/templates.types';
import { blankLines, chorusWords } from './chorus.utils';
import type { ChorusTrack } from './chorusChecks';
import { chorusTracks, lyricFinding } from './chorusChecks';
import { swipeAnswer, trackLabel } from './checks.utils';

interface WordList {
  label: string;
  words: readonly string[];
}

const WORD_LISTS: WordList[] = Object.values(WORD_LIST);

// A word the title gives away is no puzzle.
function hideableWords(track: ChorusTrack): string[] {
  const titleWords = new Set(chorusWords([track.title]));
  const words = chorusWords(track.chorus).filter((word) => !titleWords.has(word));

  return [...new Set(words)];
}

function hiddenWordFindings(ctx: CheckContext, track: ChorusTrack, word: string): Finding[] {
  const own = WORD_LISTS.find((list) => list.words.includes(word));
  if (!own) {
    return [];
  }
  const other = ctx.rng.pick(WORD_LISTS.filter((list) => list !== own));
  const blanked = blankLines(track.chorus, word);
  const claims = [
    { list: own.label, truth: true },
    { list: other.label, truth: false },
  ];

  return claims.map(({ list, truth }) =>
    lyricFinding(CHECK_ID.wordListMention, [track], swipeAnswer(truth), {
      track: trackLabel(track),
      blanked,
      word,
      list,
    }),
  );
}

export function wordListMention(ctx: CheckContext): Finding[] {
  return chorusTracks(ctx.tracks).flatMap((track) =>
    hideableWords(track).flatMap((word) => hiddenWordFindings(ctx, track, word)),
  );
}
