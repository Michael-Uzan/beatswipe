import { CARD_FORMAT, MATCH_STATUS } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { loadPlaces } from '../config/places/loadPlaces';
import { fakeEnrichDeps } from '../enrich/fakeEnrichDeps';
import { buildComparisons } from '../places/buildComparisons';
import { FakeDeezerClient } from '../sources/deezer/FakeDeezerClient';
import { fakeQuizDeps } from './fakeQuizDeps';
import { generateQuiz } from './generateQuiz';
import { guessFakesFor, quizPlaylist, releaseDateOf } from './generateQuiz.fixtures';

const COMPARISONS = buildComparisons(loadPlaces());

async function playlistFacts(quizCount: number): Promise<string[]> {
  const { playlist, records } = quizPlaylist(40);
  const releases = Object.fromEntries(
    records.map((record, index) => [record.deezerId, releaseDateOf(index + 1)]),
  );
  const enrich = fakeEnrichDeps({ deezer: new FakeDeezerClient({}, releases) });
  await enrich.tracks.upsertMany(records);
  // The same song listed again under a second video.
  const again = playlist.videos.find((video) => video.match.status === MATCH_STATUS.matched);
  const videos = again
    ? [...playlist.videos, { ...again, position: 99, videoId: 'vid99' }]
    : playlist.videos;
  const { id } = await enrich.playlists.upsert({ ...playlist, videos });
  const deps = fakeQuizDeps({ enrich, comparisons: COMPARISONS });
  const facts: string[] = [];
  for (let quiz = 0; quiz < quizCount; quiz++) {
    const { quizId } = await generateQuiz(id, deps);
    const stored = await deps.quizzes.findById(quizId);
    facts.push(...(stored?.cards.flatMap((card) => card.reveal.didYouKnow?.text ?? []) ?? []));
  }

  return facts.filter((text) => text.includes('songs we know in this playlist'));
}

async function guessQuizzes(matched: number, hasPreviews: boolean) {
  const { playlist, records } = quizPlaylist(matched);
  const releases = Object.fromEntries(
    records.map((record, index) => [record.deezerId, releaseDateOf(index + 1)]),
  );
  const enrich = fakeEnrichDeps({ deezer: new FakeDeezerClient({}, releases) });
  await enrich.tracks.upsertMany(records);
  const { id } = await enrich.playlists.upsert(playlist);
  const guess = guessFakesFor(hasPreviews ? records : []);
  const deps = fakeQuizDeps({ enrich, guess: guess.deps });

  async function nextQuiz() {
    const { quizId, cards } = await generateQuiz(id, deps);
    const stored = await deps.quizzes.findById(quizId);
    const guessed = (stored?.cards ?? []).flatMap(({ answer }) =>
      answer.format === CARD_FORMAT.guess ? [answer.isrc] : [],
    );

    return { cards, guessed, tries: stored?.tries };
  }

  return { nextQuiz, downloads: guess.downloads };
}

describe('generateQuiz', () => {
  it('starts an empty try list for each guess card under its final id, and no other', async () => {
    const { nextQuiz } = await guessQuizzes(12, true);
    const { cards, tries } = await nextQuiz();
    const guessIds = cards.filter((card) => card.format === CARD_FORMAT.guess).map(({ id }) => id);

    expect(guessIds).toHaveLength(3);
    expect(tries).toEqual(Object.fromEntries(guessIds.map((cardId) => [cardId, []])));
  });

  it('still gives 10 normal cards when no song can be guessed', async () => {
    const { nextQuiz } = await guessQuizzes(12, false);
    const { cards, tries } = await nextQuiz();

    expect(cards).toHaveLength(10);
    expect(cards.filter((card) => card.format === CARD_FORMAT.guess)).toEqual([]);
    expect(tries).toEqual({});
  });

  it('asks for another song in the next quiz', async () => {
    const { nextQuiz } = await guessQuizzes(11, true);
    const first = await nextQuiz();
    const second = await nextQuiz();

    expect(second.guessed).not.toEqual(first.guessed);
  });

  it('does not download a preview again when a song is guessed again', async () => {
    const { nextQuiz, downloads } = await guessQuizzes(10, true);
    const guessed: string[] = [];
    for (let quiz = 0; quiz < 12; quiz++) {
      guessed.push(...(await nextQuiz()).guessed);
    }

    expect(guessed).toHaveLength(12);
    expect(downloads).toHaveLength(new Set(guessed).size);
  });

  it('totals every matched song of the playlist once, not only the 15 in the quiz', async () => {
    const facts = await playlistFacts(10);

    expect(facts.length).toBeGreaterThan(0);
    for (const text of facts) {
      expect(text).toContain('the 40 songs we know in this playlist: 5 hours 5 minutes.');
    }
  });
});
