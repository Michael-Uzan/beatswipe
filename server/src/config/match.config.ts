// minScore is a starting value; the import eval tunes it (false matches first).
export const MATCH = {
  minScore: 0.75,
  weights: { title: 0.55, artist: 0.35, duration: 0.1 },
  durationToleranceSec: 5,
  durationZeroAtSec: 30,
  versionPenalty: 0.25,
  minArtistScore: 0.4,
} as const;
