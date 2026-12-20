import type { MatchVia } from '@beatswipe/shared';

import type { DeezerTrack } from './deezer.types';

export interface WantedTrack {
  artist: string;
  title: string;
  durationSec: number;
}

export interface ScoredTrack {
  track: DeezerTrack;
  score: number;
}

export interface TrackMatch extends ScoredTrack {
  via: MatchVia;
}

export interface MatchOptions {
  allowSwap: boolean;
}
