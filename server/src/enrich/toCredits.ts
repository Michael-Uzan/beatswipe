import { MB_REL, MB_WRITER_TYPES } from '../consts/musicbrainz.consts';
import type { MbData } from '../types/enrich.types';
import type { MbRecording, MbRecordingRef } from '../types/musicbrainz.types';

type Relation = MbRecording['relations'][number];

function unique(names: string[]): string[] {
  return [...new Set(names)];
}

// An "assistant" credit is usually an engineer: naming them as producer would make a false card.
function artistNames(
  relations: Array<Pick<Relation, 'type' | 'artist' | 'attributes'>>,
  types: readonly string[],
) {
  const credited = relations.filter(
    (rel) => types.includes(rel.type) && !rel.attributes.includes(MB_REL.assistant),
  );

  return unique(credited.flatMap((rel) => (rel.artist ? [rel.artist.name] : [])));
}

// Same ISRC = same master, so a duplicate entry dated by a compilation takes the earliest date.
function earliestDate(refs: MbRecordingRef[]): string | null {
  const dates = refs.flatMap((ref) => (ref.firstReleaseDate ? [ref.firstReleaseDate] : []));

  return dates.sort()[0] ?? null;
}

// An ISRC can map to several recordings (edits, remasters); the closest length is the one we heard.
export function pickRecording(refs: MbRecordingRef[], durationSec: number): MbRecordingRef | null {
  const wantedMs = durationSec * 1000;
  const gap = (ref: MbRecordingRef) =>
    ref.lengthMs === null ? Number.POSITIVE_INFINITY : Math.abs(ref.lengthMs - wantedMs);
  const [closest] = [...refs].sort((a, b) => gap(a) - gap(b));

  return closest ? { ...closest, firstReleaseDate: earliestDate(refs) } : null;
}

export function toCredits(recording: MbRecording, ref: MbRecordingRef): MbData {
  const performance = recording.relations.find((rel) => rel.type === MB_REL.performance);
  const workRelations = performance?.work?.relations ?? [];
  // "backward" = this work is based on that one (a sample source); "forward" = later songs built on it.
  const basedOn = workRelations.flatMap((rel) =>
    rel.type === MB_REL.basedOn && rel.direction === MB_REL.backward && rel.work
      ? [rel.work.title]
      : [],
  );
  const credits = {
    recordingId: recording.id,
    firstReleaseDate: ref.firstReleaseDate,
    writers: artistNames(workRelations, MB_WRITER_TYPES),
    producers: artistNames(recording.relations, [MB_REL.producer]),
    isCover: performance?.attributes.includes(MB_REL.cover) ?? false,
    basedOn: unique(basedOn),
  };

  return credits;
}
