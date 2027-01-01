import { GUESS } from '../config/guess.config';
import type { GuessDeps, GuessSongRecord } from '../types/guess.types';
import type { TrackRecord } from '../types/store.types';
import { createRng } from '../utils/random.utils';
import { cutClips } from './audio/cutClips';
import { albumDetails, musicbrainzFacts } from './songFacts';

async function readSaved(isrc: string, deps: GuessDeps): Promise<GuessSongRecord | null> {
  try {
    return await deps.songs.find(isrc);
  } catch (error) {
    deps.onError(error);

    return null;
  }
}

async function saveSong(song: GuessSongRecord, deps: GuessDeps): Promise<GuessSongRecord> {
  const stamped = { ...song, savedAt: deps.now() };
  try {
    await deps.songs.save(stamped);
  } catch (error) {
    deps.onError(error);
  }

  return stamped;
}

async function addFacts(
  song: GuessSongRecord,
  record: TrackRecord,
  deps: GuessDeps,
): Promise<GuessSongRecord> {
  const facts = await musicbrainzFacts(song, record, deps);

  return { ...song, ...facts };
}

// The preview url stays in here: it expires and carries an access token.
async function cutSong(record: TrackRecord, deps: GuessDeps): Promise<GuessSongRecord | null> {
  const media = await deps.deezer.getMedia(record.deezerId);
  if (media.previewUrl === null) {
    return null;
  }
  const audio = await deps.decode(await deps.download(media.previewUrl));
  const clips = cutClips(audio, createRng(record.isrc));
  if (clips === null) {
    return null;
  }
  const draft: GuessSongRecord = {
    isrc: record.isrc,
    version: GUESS.recordVersion,
    clips,
    ...albumDetails(record, media),
    coverCount: null,
    factsDone: false,
    savedAt: deps.now(),
  };

  return addFacts(draft, record, deps);
}

export async function prepareGuessSong(
  record: TrackRecord,
  deps: GuessDeps,
): Promise<GuessSongRecord | null> {
  try {
    const saved = await readSaved(record.isrc, deps);
    if (saved?.version === GUESS.recordVersion) {
      return saved.factsDone ? saved : await saveSong(await addFacts(saved, record, deps), deps);
    }
    const song = await cutSong(record, deps);

    return song === null ? null : await saveSong(song, deps);
  } catch (error) {
    deps.onError(error);

    return null;
  }
}
