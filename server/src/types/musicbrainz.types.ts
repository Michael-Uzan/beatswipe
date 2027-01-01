import type { z } from 'zod';

import type {
  mbRecordingSchema,
  mbReleasesResponseSchema,
  mbWorkSchema,
} from '../sources/musicbrainz/musicbrainz.schemas';
import type { HttpDeps, Throttle } from './http.types';

export interface MbRecordingRef {
  id: string;
  title: string;
  lengthMs: number | null;
  firstReleaseDate: string | null;
}

export type MbRecording = z.infer<typeof mbRecordingSchema>;

export type MbRelease = z.infer<typeof mbReleasesResponseSchema>['releases'][number];

export type MbWork = z.infer<typeof mbWorkSchema>;

export interface MusicbrainzClient {
  lookupIsrc: (isrc: string) => Promise<MbRecordingRef[]>;
  getRecording: (id: string) => Promise<MbRecording>;
  firstAlbum: (recordingId: string, artist: string) => Promise<string | null>;
  coverCount: (recordingId: string) => Promise<number | null>;
}

export interface MusicbrainzClientConfig {
  http: HttpDeps;
  throttle: Throttle;
}
