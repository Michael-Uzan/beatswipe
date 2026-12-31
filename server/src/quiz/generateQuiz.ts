import {
  API_ERROR_CODE,
  type EnrichPlaylistResponse,
  type GenerateQuizResponse,
  MATCH_STATUS,
} from '@beatswipe/shared';

import { AppError } from '../app/AppError';
import { TEMPLATES } from '../config/templates.config';
import { API_ERROR_MESSAGE } from '../consts/apiError.consts';
import { HTTP_STATUS } from '../consts/http.consts';
import { enrichPlaylist } from '../enrich/enrichPlaylist';
import { toQuizTrack } from '../templates/toQuizTrack';
import type { QuizDeps } from '../types/quiz.types';
import type { QuizTrack } from '../types/templates.types';
import { buildQuiz } from './buildQuiz';

// Videos the user can fix by hand (manual endpoint); duplicates are already in the quiz.
const FIXABLE = new Set<string>([MATCH_STATUS.unmatched, MATCH_STATUS.lookupFailed]);

async function notEnoughTracks(playlistId: string, matched: number, deps: QuizDeps) {
  const playlist = await deps.enrich.playlists.findById(playlistId);
  const unmatched = (playlist?.videos ?? [])
    .filter((video) => FIXABLE.has(video.match.status))
    .map(({ position, videoId, rawTitle, match }) => ({
      position,
      videoId,
      rawTitle,
      status: match.status,
    }));
  const details = { matched, needed: TEMPLATES.minQuizTracks, unmatched };

  return new AppError(
    API_ERROR_CODE.notEnoughTracks,
    HTTP_STATUS.unprocessableEntity,
    API_ERROR_MESSAGE.notEnoughTracks,
    { details },
  );
}

// Re-read after enrich: the records now carry this run's sources and release year.
async function quizTracksOf(enriched: EnrichPlaylistResponse, deps: QuizDeps) {
  const isrcs = enriched.tracks.map((track) => track.isrc);
  const found = await deps.enrich.tracks.findMany(isrcs);
  const records = new Map(found.map((record) => [record.isrc, record]));
  const tracks: QuizTrack[] = enriched.tracks.flatMap((summary) => {
    const record = records.get(summary.isrc);

    return record ? [toQuizTrack(record, summary.trackNumber)] : [];
  });

  return tracks;
}

// Every matched song of the playlist, each once, for the whole-playlist fact.
async function playlistLengthsOf(playlistId: string, deps: QuizDeps): Promise<number[]> {
  const playlist = await deps.enrich.playlists.findById(playlistId);
  const isrcs = (playlist?.videos ?? []).flatMap(({ match }) =>
    match.status === MATCH_STATUS.matched && match.track ? [match.track.isrc] : [],
  );
  const records = await deps.enrich.tracks.findMany([...new Set(isrcs)]);

  return records.map((record) => record.durationSec);
}

export async function generateQuiz(
  playlistId: string,
  deps: QuizDeps,
): Promise<GenerateQuizResponse> {
  const enriched = await enrichPlaylist(playlistId, deps.enrich);
  if (enriched.tracks.length < TEMPLATES.minQuizTracks) {
    throw await notEnoughTracks(playlistId, enriched.tracks.length, deps);
  }
  const tracks = await quizTracksOf(enriched, deps);
  const seed = deps.newSeed();
  const history = await deps.quizzes.recentHistory(playlistId, TEMPLATES.recentQuizzesToSkip);
  const playlistLengthsSec = await playlistLengthsOf(playlistId, deps);
  const built = buildQuiz(tracks, {
    currentYear: deps.currentYear(),
    seed,
    anchors: deps.anchors,
    history,
    comparisons: deps.comparisons,
    playlistLengthsSec,
  });
  const trackList = enriched.tracks.map(({ trackNumber, artist, title }) => ({
    trackNumber,
    artist,
    title,
  }));
  const quiz = await deps.quizzes.create({
    playlistId,
    seed,
    createdAt: deps.enrich.now(),
    tracks: trackList,
    cards: built.cards,
    answers: [],
    partial: built.partial,
  });
  const response: GenerateQuizResponse = {
    quizId: quiz.id,
    tracks: trackList,
    cards: built.cards.map((stored) => stored.card),
    partial: built.partial,
  };

  return response;
}
