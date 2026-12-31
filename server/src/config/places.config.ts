export const PLACES = {
  // How far a trip may be from the music, as a share of the music's length.
  tolerance: 0.03,
  // Over all sorts of distance fact together.
  maxDistanceFacts: 2,
  // One way, or there and back.
  maxWays: 2,
  // Laps, or trips around the bases.
  maxRepeats: 4,
  maxSoundKm: 6000,
} as const;
