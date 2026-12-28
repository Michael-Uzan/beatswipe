import { toQuizTrack } from '../../src/templates/toQuizTrack';
import type { QuizTrack } from '../../src/types/templates.types';
import { CARDS_EVAL } from './cards.config';
import type { EnrichedFixture } from './cards.types';

function isRecordShape(raw: unknown): raw is EnrichedFixture {
  const playlists = (raw as { playlists?: unknown[] } | null)?.playlists;

  return Array.isArray(playlists) && playlists.every((item) => 'records' in (item as object));
}

// Records are turned into quiz tracks at print time, so toQuizTrack fixes need no re-record.
export function quizPlaylistsOf(raw: unknown): QuizTrack[][] {
  if (!isRecordShape(raw)) {
    throw new Error(`the fixture is the old shape: run \`${CARDS_EVAL.recordCommand}\` again`);
  }

  return raw.playlists.map(({ records }) =>
    records.map((record, index) => toQuizTrack(record, index + 1)),
  );
}
