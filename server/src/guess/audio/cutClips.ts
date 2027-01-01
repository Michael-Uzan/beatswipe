import { GUESS } from '../../config/guess.config';
import type { Clip, DecodedAudio } from '../../types/guess.types';
import type { Rng } from '../../types/templates.types';
import { pickClipSeconds, secondsDb } from './loudness.utils';
import { toWav } from './wav.utils';

function cutClip(audio: DecodedAudio, startSec: number, seconds: number): Clip {
  const { samples, sampleRate } = audio;
  const start = startSec * sampleRate;
  const end = start + Math.round(seconds * sampleRate);
  const wav = toWav(samples.subarray(start, end), sampleRate);

  return { startSec, wav };
}

export function cutClips(audio: DecodedAudio, rng: Rng): Clip[] | null {
  const picked = pickClipSeconds(secondsDb(audio), rng);
  if (picked === null) {
    return null;
  }

  const [firstStart, secondStart] = picked;
  const [firstSeconds, secondSeconds] = GUESS.clip.seconds;

  return [cutClip(audio, firstStart, firstSeconds), cutClip(audio, secondStart, secondSeconds)];
}
