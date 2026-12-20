import type { ImportedVideo, MatchedTrack, MatchVia, ParseRule } from '@beatswipe/shared';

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
  // Default true. false = the song is not on Deezer, so any match is a false match.
  onDeezer?: boolean;
  // Only where comparing names would grade the match wrongly.
  acceptIsrcs?: string[];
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

export interface MatchMiss {
  videoId: string;
  got: MatchedTrack | null;
  expected: ArtistTitlePair;
}

export interface MatchScore {
  songsOnDeezer: number;
  matchAccuracy: number;
  falseMatchRate: number;
  unmatchedRate: number;
  offCatalogMatched: number;
  byVia: Record<MatchVia, { count: number; correct: number }>;
  misses: MatchMiss[];
}

export interface ImportBaseline {
  bothCorrect: number;
  // matchAccuracy is a floor, falseMatchRate a ceiling.
  matchAccuracy?: number;
  falseMatchRate?: number;
}

export interface Verdict {
  result: ImportedVideo;
  label: Label;
  artistOk: boolean;
  titleOk: boolean;
  bothOk: boolean;
}
