import type { ImportedVideo, ParseRule } from '@beatswipe/shared';

// Raw YouTube response bodies only: no urls, no api key.
export interface Recording {
  playlistId: string;
  recordedAt: string;
  playlistItems: unknown;
  videos: unknown;
}

export interface Label {
  videoId: string;
  artist: string;
  title: string;
  releaseYear: number | null;
  isSong: boolean;
  note?: string;
}

export interface ArtistTitlePair {
  artist: string;
  title: string;
}

export interface Miss {
  videoId: string;
  got: ArtistTitlePair;
  expected: ArtistTitlePair;
}

export interface RuleScore {
  count: number;
  bothCorrect: number;
}

export interface ImportScore {
  songs: number;
  nonSongs: number;
  unlabeled: number;
  artistAccuracy: number;
  titleAccuracy: number;
  bothCorrect: number;
  yearCoverage: number;
  byRule: Record<ParseRule, RuleScore>;
  misses: Miss[];
}

export interface ImportBaseline {
  bothCorrect: number;
}

export interface Verdict {
  result: ImportedVideo;
  label: Label;
  artistOk: boolean;
  titleOk: boolean;
  bothOk: boolean;
}
