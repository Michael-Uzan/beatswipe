import { describe, expect, it } from 'vitest';

import { TOPIC } from '@beatswipe/shared';

import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import type { Finding, QuizTrack } from '../../types/templates.types';
import { createRng } from '../../utils/random.utils';
import { TEST_BAND, TEST_ROUND } from '../anchors/anchors.fixtures';
import { quizTrack } from '../checks/checks.fixtures';
import { songFinding, swipeAnswer, trackLabel } from '../checks/checks.utils';
import { didYouKnowFor } from './didYouKnowFor';
import { RENDER_ANCHORS } from './render.fixtures';

const RNG = createRng('dyk');
const WIKI_URL = 'https://en.wikipedia.org/wiki/Invented_song';
const NUMBER_ONE = 'It reached No. 1 in 1994 in an invented country.';
const MOON = 'It was the first song played on the invented moon radio station.';

function wikiTrack(overrides: Partial<QuizTrack> = {}): QuizTrack {
  return quizTrack(1, {
    year: 1994,
    writers: ['Ann Writer'],
    wiki: { url: WIKI_URL, facts: [NUMBER_ONE, MOON] },
    ...overrides,
  });
}

function releaseCard(track: QuizTrack): Finding {
  return songFinding({
    checkId: CHECK_ID.decadeSong,
    topic: TOPIC.releaseHistory,
    tracks: [track],
    answer: swipeAnswer(true),
    slots: { track: trackLabel(track), decade: '90s' },
    usedFacts: [],
  });
}

describe('didYouKnowFor', () => {
  it('a song card tells a Wikipedia fact about its song, linked to the article', () => {
    const track = wikiTrack();
    const fact = didYouKnowFor(releaseCard(track), [track], RENDER_ANCHORS, RNG);

    expect(fact).toEqual({ text: NUMBER_ONE, sourceUrl: WIKI_URL });
  });

  it('a did-you-know never spoils the fact the card asked about', () => {
    const track = wikiTrack();
    const yearCard: Finding = { ...releaseCard(track), usedFacts: [FACT_KEY.year] };

    expect(didYouKnowFor(yearCard, [track], RENDER_ANCHORS, RNG).text).toBe(MOON);
  });

  it('no fact repeats within a quiz', () => {
    const track = wikiTrack();
    const seen = new Set([NUMBER_ONE]);

    expect(didYouKnowFor(releaseCard(track), [track], RENDER_ANCHORS, RNG, seen).text).toBe(MOON);
  });

  it('a cover without Wikipedia facts names its original', () => {
    const track = wikiTrack({ wiki: null, isCover: true, basedOn: ['Old One'] });

    expect(didYouKnowFor(releaseCard(track), [track], RENDER_ANCHORS, RNG).text).toContain(
      'Old One',
    );
  });

  it('a song card without extra facts falls back to a library fact for its topic, never dull trivia', () => {
    const track = wikiTrack({ wiki: null });
    const fact = didYouKnowFor(releaseCard(track), [track], RENDER_ANCHORS, RNG);

    expect(fact.text).toBe(TEST_BAND.didYouKnow);
    expect(fact.sourceUrl).toBe(TEST_BAND.sources[0]?.url);
  });

  it('when the topic facts are used up it takes any unseen library fact', () => {
    const track = wikiTrack({ wiki: null });
    const seen = new Set([TEST_BAND.didYouKnow]);
    const fact = didYouKnowFor(releaseCard(track), [track], RENDER_ANCHORS, RNG, seen);

    expect(seen.has(fact.text)).toBe(false);
    expect(RENDER_ANCHORS.map((anchor) => anchor.didYouKnow)).toContain(fact.text);
  });

  it('an anchor card uses its own anchor record', () => {
    const anchorCard: Finding = { ...releaseCard(wikiTrack()), anchorId: TEST_ROUND.id };
    const fact = didYouKnowFor(anchorCard, [], RENDER_ANCHORS, RNG);

    expect(fact).toEqual({ text: TEST_ROUND.didYouKnow, sourceUrl: TEST_ROUND.sources[0]?.url });
  });

  it('with no library facts at all it still returns a music fact', () => {
    const track = wikiTrack({ wiki: null });

    expect(didYouKnowFor(releaseCard(track), [track], [], RNG).text.length).toBeGreaterThan(10);
  });
});
