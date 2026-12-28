import path from 'node:path';

const evalsRoot = path.join(import.meta.dirname, '..');

export const CARDS_EVAL = {
  fixtureFile: path.join(evalsRoot, 'datasets/cards/enriched-tracks.json'),
  defaultCount: 50,
  seedPrefix: 'sample',
  recordCommand: 'pnpm --filter server eval:record-enriched',
} as const;
