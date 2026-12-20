export const MATCH_STATUS = {
  matched: 'matched',
  unmatched: 'unmatched',
  duplicate: 'duplicate',
  lookupFailed: 'lookupFailed',
} as const;

export const MATCH_VIA = {
  strict: 'strict',
  loose: 'loose',
  swapped: 'swapped',
  manual: 'manual',
} as const;
