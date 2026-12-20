import path from 'node:path';

const evalsRoot = path.join(import.meta.dirname, '..');

export const ENRICH_EVAL = {
  wikiLabelsFile: path.join(evalsRoot, 'datasets/enrich/wiki-labels.json'),
  resultsDir: path.join(evalsRoot, 'results'),
  // Step 4 of the phase 3 plan: below these, look at the misses before the gate.
  minWikiPrecision: 0.9,
  minChorusRate: 0.6,
} as const;
