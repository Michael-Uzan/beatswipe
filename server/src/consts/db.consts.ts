export const COLLECTION = {
  tracks: 'tracks',
  playlists: 'playlists',
  quizzes: 'quizzes',
  guessSongs: 'guessSongs',
} as const;

// ObjectId.isValid also accepts any 12-char string; only 24 hex chars are real ids.
export const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

export const SECONDS_PER_DAY = 86_400;
