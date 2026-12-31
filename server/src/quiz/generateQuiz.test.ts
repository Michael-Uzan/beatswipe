import { MATCH_STATUS } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { loadPlaces } from '../config/places/loadPlaces';
import { fakeEnrichDeps } from '../enrich/fakeEnrichDeps';
import { buildComparisons } from '../places/buildComparisons';
import { FakeDeezerClient } from '../sources/deezer/FakeDeezerClient';
import { fakeQuizDeps } from './fakeQuizDeps';
import { generateQuiz } from './generateQuiz';
import { quizPlaylist, releaseDateOf } from './generateQuiz.fixtures';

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

describe('generateQuiz', () => {
  it('totals every matched song of the playlist once, not only the 15 in the quiz', async () => {
    const facts = await playlistFacts(10);

    expect(facts.length).toBeGreaterThan(0);
    for (const text of facts) {
      expect(text).toContain('the 40 songs we know in this playlist: 5 hours 5 minutes.');
    }
  });
});
