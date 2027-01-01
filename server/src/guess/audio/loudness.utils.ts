import { GUESS } from '../../config/guess.config';
import type { DecodedAudio } from '../../types/guess.types';
import type { Rng } from '../../types/templates.types';

function rmsDb(samples: Float32Array): number {
  let sum = 0;
  for (const sample of samples) {
    sum += sample * sample;
  }

  return 10 * Math.log10(sum / samples.length);
}

export function secondsDb(audio: DecodedAudio): number[] {
  const { samples, sampleRate } = audio;
  const db: number[] = [];
  for (let start = 0; start + sampleRate <= samples.length && sampleRate > 0; start += sampleRate) {
    db.push(rmsDb(samples.subarray(start, start + sampleRate)));
  }

  return db;
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const low = sorted[Math.floor((sorted.length - 1) / 2)] ?? 0;
  const high = sorted[Math.ceil((sorted.length - 1) / 2)] ?? 0;

  return (low + high) / 2;
}

// The first and last seconds are skipped: previews fade in and out.
function usableSeconds(db: readonly number[]): number[] {
  const { floorDb, withinMedianDb } = GUESS.clip;
  const threshold = Math.max(floorDb, median(db) - withinMedianDb);

  return db.flatMap((level, i) => (i > 0 && i < db.length - 1 && level >= threshold ? [i] : []));
}

// Every second the clip touches has to be usable, not just the one it starts in.
function clipStarts(usable: readonly number[], clipSeconds: number): number[] {
  const touched = Array.from({ length: Math.ceil(clipSeconds) }, (_, i) => i);

  return usable.filter((start) => touched.every((offset) => usable.includes(start + offset)));
}

export function pickClipSeconds(db: number[], rng: Rng): [number, number] | null {
  const usable = usableSeconds(db);
  const [firstSeconds, secondSeconds] = GUESS.clip.seconds;
  const secondStarts = clipStarts(usable, secondSeconds);
  const pairs = clipStarts(usable, firstSeconds).flatMap((first) =>
    secondStarts
      .filter((second) => second - first >= GUESS.clip.minGapSec)
      .map((second): [number, number] => [first, second]),
  );

  return pairs.length === 0 ? null : rng.pick(pairs);
}
