import { quizCardSchema, REVEAL_NOTE, revealSchema } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { SOURCE_STATUS } from '../consts/enrich.consts';
import type { GuessSongRecord } from '../types/guess.types';
import type { TrackRecord } from '../types/store.types';
import type { QuizTrack } from '../types/templates.types';
import { buildGuessCard } from './buildGuessCard';
import { fakeGuessTrack } from './fakeGuessDeps';

const URL = 'https://en.wikipedia.org/wiki/Invented_Song';
const CHART = 'The song peaked at number three in Norway.';
const STORY = 'The melody was first hummed on a night train.';
const EXTRACT = `"Zombie" is an invented song. ${CHART} ${STORY}`;

function quizTrack(overrides: Partial<QuizTrack> = {}): QuizTrack {
  const base: QuizTrack = {
    number: 3,
    label: '"Zombie"',
    isrc: 'GBAAN9400343',
    artist: 'The Cranberries',
    title: 'Zombie',
    album: 'Some Hits',
    durationSec: 306,
    rank: 800000,
    year: 1994,
    bpm: null,
    key: null,
    writers: null,
    producers: null,
    isCover: false,
    basedOn: null,
    chorus: ['Paper boats on the kitchen floor'],
    wiki: { url: URL, facts: [CHART, STORY] },
  };

  return { ...base, ...overrides };
}

function trackRecord(): TrackRecord {
  const page = { pageTitle: 'Zombie', url: URL, extract: EXTRACT };

  return fakeGuessTrack({
    isrc: 'GBAAN9400343',
    enrichment: { wikipedia: { status: SOURCE_STATUS.found, at: new Date(0), data: page } },
  });
}

function songRecord(overrides: Partial<GuessSongRecord> = {}): GuessSongRecord {
  const base: GuessSongRecord = {
    isrc: 'GBAAN9400343',
    version: 1,
    clips: [],
    album: 'No Need to Argue',
    albumPending: false,
    imageUrl: 'https://images.example/cover.jpg',
    coverCount: null,
    factsDone: true,
    savedAt: new Date(0),
  };

  return { ...base, ...overrides };
}

function build(track: Partial<QuizTrack> = {}, others: QuizTrack[] = []) {
  const own = quizTrack(track);
  const input = {
    track: own,
    record: trackRecord(),
    song: songRecord(),
    viewCount: null,
    allTracks: [own, ...others],
  };

  return buildGuessCard(input);
}

describe('buildGuessCard: what the player gets', () => {
  it('does not build a card the client schema rejects', () => {
    const { card } = build().stored;

    expect(quizCardSchema.safeParse(card).success).toBe(true);
    expect(card).toMatchObject({
      format: 'guess',
      text: 'Which song is this?',
      guess: { triesLeft: 3, blanks: '______', clip: 1 },
      options: null,
      trackNumbers: [],
      topics: ['STORIES'],
      origin: 'template',
      anchorWorld: null,
    });
  });

  it('does not name the song, artist or ISRC before the player finishes', () => {
    const sent = JSON.stringify(build().stored.card).toLowerCase();

    expect(sent).not.toContain('zombie');
    expect(sent).not.toContain('cranberries');
    expect(sent).not.toContain('gbaan9400343');
  });
});

describe('buildGuessCard: answer and reveal', () => {
  it('does not put the title noise into the answer or the explanation', () => {
    const { stored } = build({ title: 'Zombie - Remastered' });

    expect(stored.reveal).toMatchObject({
      correctAnswer: 'Zombie',
      correctOptionIds: null,
      explanation: 'This was "Zombie" by The Cranberries.',
    });
    expect(stored.answer).toMatchObject({
      format: 'guess',
      isrc: 'GBAAN9400343',
      title: 'Zombie',
      accepted: ['Zombie', 'Zombie - Remastered'],
    });
  });

  it('does not miss a fact on the reveal', () => {
    const { stored } = build();

    expect(stored.reveal.song).toEqual({
      title: 'Zombie',
      artist: 'The Cranberries',
      year: 1994,
      album: 'No Need to Argue',
      imageUrl: 'https://images.example/cover.jpg',
      chorus: ['Paper boats on the kitchen floor'],
      impact: { text: CHART, sourceUrl: URL },
    });
    const reveal = { ...stored.reveal, correct: true, song: null };
    expect(revealSchema.safeParse(reveal).success).toBe(true);
  });

  it('does not guess a year that is not trusted', () => {
    expect(build({ year: null }).stored.reveal.song?.year).toBeNull();
  });

  it('does not tell the impact sentence twice as the story', () => {
    expect(build().stored.reveal.didYouKnow).toEqual({
      text: STORY,
      sourceUrl: URL,
      kind: REVEAL_NOTE.fact,
    });
    expect(build({ wiki: { url: URL, facts: [CHART] } }).stored.reveal.didYouKnow).toBeNull();
    expect(build({ wiki: null }).stored.reveal.didYouKnow).toBeNull();
  });

  it('does not drop the impact of an article without hook sentences', () => {
    expect(build({ wiki: null }).stored.reveal.song?.impact?.text).toBe(CHART);
  });

  it('does not use the original song article for a cover', () => {
    const { reveal } = build({ isCover: true }).stored;

    expect(reveal.song?.impact).toBeNull();
    expect(reveal.didYouKnow).toBeNull();
  });

  it('does not reject or forget other quiz songs when checking typos', () => {
    const others = [
      quizTrack({ isrc: 'other-1', title: 'Linger (Remastered)' }),
      quizTrack({ isrc: 'other-2', title: 'Zombie - Live' }),
    ];
    const { stored } = build({}, others);

    expect(stored.answer).toMatchObject({
      otherTitles: ['Linger', 'Linger (Remastered)', 'Zombie - Live'],
    });
  });

  it('does not repeat the same song because of its wording', () => {
    const { stored, track } = build();

    expect(stored.fingerprint).toBe('guessSong|GBAAN9400343|-');
    expect(stored).toMatchObject({ anchorId: null, difficulty: 'near' });
    expect(track.isrc).toBe('GBAAN9400343');
  });
});
