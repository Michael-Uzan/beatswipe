import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { TEMPLATES } from '../config/templates.config';
import { DISTANCE_KIND } from '../consts/arrange.consts';
import { CHECK_ID, FACT_KEY } from '../consts/templates.consts';
import { chorusWords } from '../templates/checks/chorus.utils';
import { isSameWord } from '../templates/checks/wrongWords.utils';
import { labelTracks } from '../templates/labelTracks';
import type { ArrangedItem } from '../types/arrange.types';
import type { QuizTrack } from '../types/templates.types';
import { buildQuizDetailed } from './buildQuiz';
import { GUARD_TRACKS } from './guard.fixtures';
import { BARE_TRACKS, SMALL_TRACKS, WIDE_TRACKS } from './guard.playlists.fixtures';
import { contextFor, sharesFact } from './quizGuard.helpers';

const SEEDS = Array.from({ length: 200 }, (_, index) => `sound-${index}`);
const SOUND_KINDS: string[] = [DISTANCE_KIND.tower, DISTANCE_KIND.stadium, DISTANCE_KIND.space];

const BUILT = [GUARD_TRACKS, WIDE_TRACKS, SMALL_TRACKS, BARE_TRACKS].flatMap((tracks) =>
  SEEDS.map((seed) => {
    const { arranged } = buildQuizDetailed(tracks, contextFor(tracks, seed));

    return { tracks, arranged };
  }),
);

function soundItems(arranged: ArrangedItem[]): ArrangedItem[] {
  return arranged.filter((item) => SOUND_KINDS.includes(item.chosen?.kindKey ?? ''));
}

function namesMusic(text: string, tracks: QuizTrack[]): boolean {
  return (
    text.includes('this playlist') ||
    labelTracks(tracks).some((track) => text.includes(track.label))
  );
}

function tempoTouches(item: ArrangedItem): number[] {
  return (item.chosen?.touches ?? [])
    .filter((touch) => touch.key === FACT_KEY.tempo)
    .map((touch) => touch.trackNumber);
}

// The word a fill-the-blank card hides, held against the song's title and label.
function givenAway(item: ArrangedItem, tracks: QuizTrack[]): boolean {
  const { finding } = item;
  if (finding?.checkId !== CHECK_ID.fillBlank || finding.answer.format !== CARD_FORMAT.single) {
    return false;
  }
  const { options, correctId } = finding.answer;
  const word = options.find((option) => option.id === correctId)?.label ?? '';
  const own = labelTracks(tracks).filter((track) => finding.trackNumbers.includes(track.number));
  const titles = own.flatMap((track) => [track.title, track.label]);

  return chorusWords(titles).some((other) => isSameWord(other, word));
}

describe('quiz guard: sound facts', () => {
  it('every sound fact names a song or the playlist', () => {
    const facts = BUILT.flatMap(({ tracks, arranged }) =>
      soundItems(arranged).map((item) => ({ tracks, text: item.chosen?.text ?? '' })),
    );

    expect(facts.length).toBeGreaterThan(0);
    expect(facts.filter(({ tracks, text }) => !namesMusic(text, tracks))).toEqual([]);
    expect(facts.filter(({ text }) => !text.includes(' Why: '))).toEqual([]);
  });

  it('a tempo fact never appears when another card asks about that tempo', () => {
    const tempoFacts = BUILT.flatMap(({ arranged }) =>
      soundItems(arranged)
        .filter((item) => tempoTouches(item).length > 0)
        .map((item) => ({ item, arranged })),
    );
    const spoiling = tempoFacts.filter(({ item, arranged }) =>
      arranged.some(
        (other) =>
          other !== item &&
          other.facts.some(
            (fact) => fact.key === FACT_KEY.tempo && tempoTouches(item).includes(fact.trackNumber),
          ),
      ),
    );

    expect(tempoFacts.length).toBeGreaterThan(0);
    expect(spoiling).toEqual([]);
  });

  it('no fill-the-blank answer is in its own title', () => {
    const broken = BUILT.filter(({ tracks, arranged }) =>
      arranged.some((item) => givenAway(item, tracks)),
    );

    expect(broken).toEqual([]);
  });

  it('every quiz keeps 10 cards and 2 multi cards', () => {
    const short = BUILT.filter(({ arranged }) => {
      const multis = arranged.filter(({ stored }) => stored.card.format === CARD_FORMAT.multi);

      return (
        arranged.length !== TEMPLATES.cardsPerQuiz ||
        multis.length !== TEMPLATES.cardMixes[0].formats.multi
      );
    });

    expect(short).toEqual([]);
  });

  it('no quiz names writers on one card and asks who shares them on another', () => {
    const naming: string[] = [CHECK_ID.manyWriters, CHECK_ID.footballTeamWriters];
    const broken = BUILT.filter(({ arranged }) =>
      arranged.some(
        (item) =>
          naming.includes(item.finding?.checkId ?? '') &&
          arranged.some(
            (other) => other.finding?.checkId === CHECK_ID.sharedWriter && sharesFact(item, other),
          ),
      ),
    );

    expect(broken).toEqual([]);
  });
});
