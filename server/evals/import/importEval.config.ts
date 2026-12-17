import path from 'node:path';

const evalsRoot = path.join(import.meta.dirname, '..');

export const IMPORT_EVAL = {
  recordingsDir: path.join(evalsRoot, 'datasets/import/recordings'),
  labelsFile: path.join(evalsRoot, 'datasets/import/labels.json'),
  baselineFile: path.join(evalsRoot, 'baselines/import.json'),
  resultsDir: path.join(evalsRoot, 'results'),
  replayApiKey: 'replay',
  saveFlag: '--save',
} as const;
