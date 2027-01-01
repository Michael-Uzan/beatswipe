import { TEMPLATES } from '../../config/templates.config';
import { isNearKey } from '../../guess/checkGuess.utils';
import { displayTitle } from '../../guess/guessTitle.utils';
import { chorusWords } from './chorus.utils';
import type { ChorusTrack } from './chorusChecks';
import { trackLabel } from './checks.utils';

// "&" is sung as "and".
function sungWords(lines: string[]): string[] {
  return chorusWords(lines.map((line) => line.replace(/&/g, ' and ')));
}

// Every run of 1 to maxWords neighbouring words, across line breaks too.
function wordRuns(words: string[], maxWords: number): string[] {
  return words.flatMap((_, start) =>
    Array.from({ length: Math.min(maxWords, words.length - start) }, (_run, extra) =>
      words.slice(start, start + extra + 1).join(''),
    ),
  );
}

function singsName(words: string[], nameWords: string[]): boolean {
  const key = nameWords.join('');
  if (key === '') {
    return false;
  }
  if (key.length < TEMPLATES.lyrics.titleTypoMinLetters) {
    return ` ${words.join(' ')} `.includes(` ${nameWords.join(' ')} `);
  }

  // One word more than the title has: "fort night" is "Fortnight".
  return wordRuns(words, nameWords.length + 1).some((run) => isNearKey(run, key));
}

// The label can be shorter than the title: "(Carry Me to) Meadowland" may show as "Meadowland".
function shownNames(track: ChorusTrack): string[][] {
  const names = new Set([displayTitle(track.title), displayTitle(trackLabel(track))]);

  return [...names].map((name) => sungWords([name]));
}

// For each song, the songs whose title its chorus contains or nearly spells.
export function titlesSungIn(choral: ChorusTrack[]): Map<ChorusTrack, Set<ChorusTrack>> {
  const named = choral.map((track) => ({ track, names: shownNames(track) }));

  return new Map(
    choral.map((track) => {
      const words = sungWords(track.chorus);
      const sung = named.filter(({ names }) => names.some((name) => singsName(words, name)));

      return [track, new Set(sung.map((one) => one.track))];
    }),
  );
}
