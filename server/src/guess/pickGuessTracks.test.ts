import { describe, expect, it } from 'vitest';

import { playlistTrack } from '../quiz/generateQuiz.fixtures';
import { toQuizTrack } from '../templates/toQuizTrack';
import type { PlayHistory, QuizTrack } from '../types/templates.types';
import { createRng } from '../utils/random.utils';
import { guessFingerprintOf } from './buildGuessCard';
import { pickGuessTracks } from './pickGuessTracks';

function songs(titles: string[]): QuizTrack[] {
  return titles.map((title, index) => {
    const record = { ...playlistTrack(index + 1), title, titleShort: title };

    return toQuizTrack(record, index + 1);
  });
}

// Newest quiz first, one list of guessed songs per quiz.
function historyWith(quizzes: QuizTrack[][]): PlayHistory {
  const recent = quizzes.map((guessed) => ({
    fingerprints: guessed.map((track) => guessFingerprintOf(track.isrc)),
    anchorIds: [],
  }));

  return { recent };
}

function titlesOf(tracks: QuizTrack[]): string[] {
  return tracks.map((track) => track.title);
}

describe('pickGuessTracks', () => {
  it('does not repeat a recently guessed song before fresh ones and older ones', () => {
    const tracks = songs(['Amber', 'Bridges', 'Candle', 'Drifter']);
    const [amber, bridges] = tracks as [QuizTrack, QuizTrack];
    // Amber was guessed in the newest quiz and again long ago: the newest one counts.
    const history = historyWith([[amber], [bridges], [amber]]);
    for (const seed of ['one', 'two', 'three']) {
      const order = titlesOf(pickGuessTracks(tracks, history, createRng(seed)));

      expect(order.slice(0, 2).sort()).toEqual(['Candle', 'Drifter']);
      expect(order.slice(2)).toEqual(['Bridges', 'Amber']);
    }
  });

  it('does not always try fresh songs in playlist order', () => {
    const tracks = songs(['Amber', 'Bridges', 'Candle', 'Drifter', 'Embers']);
    const history = historyWith([]);
    const firsts = ['1', '2', '3', '4', '5', '6'].map(
      (seed) => pickGuessTracks(tracks, history, createRng(seed))[0]?.title,
    );

    expect(new Set(firsts).size).toBeGreaterThan(1);
  });

  it('never asks for a too short, non-Latin or ambiguous title', () => {
    const tracks = songs(['Up', 'שיר ארוך', 'Hurt', 'Hurt - Remastered', 'Candle']);
    const order = pickGuessTracks(tracks, historyWith([]), createRng('seed'));

    expect(titlesOf(order)).toEqual(['Candle']);
  });
});
