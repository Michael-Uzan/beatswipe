import { API_ERROR_CODE } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { GUESS_ZOMBIE, storedCard, storedQuiz } from '../quiz/quiz.fixtures';
import { fakeQuizDeps } from '../quiz/fakeQuizDeps';
import { fakeGuessDeps } from './fakeGuessDeps';
import { parseClip, readClip } from './readClip';

const FIRST = new Uint8Array([1]);
const SECOND = new Uint8Array([2]);

async function clipDeps(usedTries: number, clips = [FIRST, SECOND]) {
  const fakes = fakeGuessDeps();
  await fakes.songs.save({
    isrc: 'ISRC1',
    version: 1,
    clips: clips.map((wav) => ({ startSec: 1, wav })),
    album: null,
    albumPending: false,
    imageUrl: null,
    coverCount: null,
    factsDone: true,
    savedAt: new Date(0),
  });
  const deps = fakeQuizDeps({ guess: fakes.deps });
  const tries = Array.from({ length: usedTries }, () => ({ guess: null, correct: false }));
  const cards = [storedCard('c1', GUESS_ZOMBIE), storedCard('c2')];
  deps.quizzes.quizzes.set('q1', storedQuiz({ cards, tries: { c1: tries } }));

  return { deps, fakes };
}

describe('readClip', () => {
  it('serves the first clip before any try', async () => {
    const { deps } = await clipDeps(0);

    await expect(readClip('q1', 'c1', 1, deps)).resolves.toEqual(FIRST);
  });

  it.each([0, 1])('keeps the second clip locked after %i tries', async (used) => {
    const { deps } = await clipDeps(used);

    await expect(readClip('q1', 'c1', 2, deps)).rejects.toMatchObject({
      code: API_ERROR_CODE.clipLocked,
      status: 403,
    });
  });

  it('unlocks the second clip after two tries', async () => {
    const { deps } = await clipDeps(2);

    await expect(readClip('q1', 'c1', 2, deps)).resolves.toEqual(SECOND);
  });

  it('serves the second clip for a card finished on the first try', async () => {
    const { deps } = await clipDeps(1);
    await deps.quizzes.recordAnswer('q1', { cardId: 'c1', answer: 'Zombie', correct: true });

    await expect(readClip('q1', 'c1', 2, deps)).resolves.toEqual(SECOND);
  });

  it.each(['c2', 'c9'])('has no clip for card %s', async (cardId) => {
    const { deps } = await clipDeps(0);

    await expect(readClip('q1', cardId, 1, deps)).rejects.toMatchObject({
      code: API_ERROR_CODE.clipNotFound,
      status: 404,
    });
  });

  it('answers not found, not a crash, when the saved song is gone', async () => {
    const { deps, fakes } = await clipDeps(0);
    fakes.songs.records.clear();

    await expect(readClip('q1', 'c1', 1, deps)).rejects.toMatchObject({
      code: API_ERROR_CODE.clipNotFound,
    });
  });

  it('answers not found when the saved song has no such clip', async () => {
    const { deps } = await clipDeps(2, [FIRST]);

    await expect(readClip('q1', 'c1', 2, deps)).rejects.toMatchObject({
      code: API_ERROR_CODE.clipNotFound,
    });
  });

  it('reports an unknown quiz like the other quiz routes', async () => {
    const { deps } = await clipDeps(0);

    await expect(readClip('nope', 'c1', 1, deps)).rejects.toMatchObject({
      code: API_ERROR_CODE.quizNotFound,
    });
  });
});

describe('parseClip', () => {
  it('reads the two clip numbers', () => {
    expect([parseClip('1'), parseClip('2')]).toEqual([1, 2]);
  });

  it.each(['0', '3', '01', '1.0', ' 1', 'x', ''])('does not accept "%s" as a clip', (param) => {
    expect(() => parseClip(param)).toThrow(
      expect.objectContaining({ code: API_ERROR_CODE.clipNotFound }),
    );
  });
});
