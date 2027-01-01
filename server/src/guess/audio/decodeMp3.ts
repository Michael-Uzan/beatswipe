import { MPEGDecoder } from 'mpg123-decoder';

import type { DecodedAudio } from '../../types/guess.types';

export function toMono(channels: readonly Float32Array[]): Float32Array {
  const length = channels[0]?.length ?? 0;
  const mono = new Float32Array(length);
  for (const channel of channels) {
    for (let i = 0; i < length; i++) {
      mono[i] = (mono[i] ?? 0) + (channel[i] ?? 0) / channels.length;
    }
  }

  return mono;
}

export async function decodeMp3(bytes: Uint8Array): Promise<DecodedAudio> {
  const decoder = new MPEGDecoder();
  await decoder.ready;

  try {
    const { channelData, samplesDecoded, sampleRate } = decoder.decode(bytes);
    const samples = toMono(channelData).subarray(0, samplesDecoded);

    return { samples, sampleRate };
  } finally {
    decoder.free();
  }
}
