import type { z } from 'zod';

import type { mbRecordingSchema } from '../sources/musicbrainz/musicbrainz.schemas';
import type { HttpDeps, Throttle } from './http.types';

export interface MbRecordingRef {
  id: string;
  title: string;
  lengthMs: number | null;
  firstReleaseDate: string | null;
}

export type MbRecording = z.infer<typeof mbRecordingSchema>;

export interface MusicbrainzClient {
  lookupIsrc: (isrc: string) => Promise<MbRecordingRef[]>;
  getRecording: (id: string) => Promise<MbRecording>;
}

export interface MusicbrainzClientConfig {
  http: HttpDeps;
  throttle: Throttle;
}
