// A candidate carrying one of these (when the wanted title doesn't) is a different recording.
export const VERSION_MARKERS = [
  'live',
  'remix',
  'karaoke',
  'instrumental',
  'acoustic',
  'cover',
  'tribute',
  'sped up',
  'slowed',
  'demo',
  'made famous by',
] as const;

export const ARTIST_JOINERS = [' & ', ', ', ' x ', ' and ', ' feat ', ' ft ', ' with '] as const;

// Deezer's title_short sometimes keeps the featured credit: "Born Again (feat. Doja Cat & RAYE)".
export const FEAT_GROUP_PATTERN = /\s*[([](feat\.?|ft\.?|featuring)\s[^()[\]]*[)\]]/gi;
