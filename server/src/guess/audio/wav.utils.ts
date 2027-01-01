import { GUESS } from '../../config/guess.config';

function writeHeader(view: DataView, dataBytes: number, sampleRate: number): void {
  function tag(offset: number, text: string): void {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  }

  tag(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  tag(8, 'WAVE');
  tag(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, 'data');
  view.setUint32(40, dataBytes, true);
}

// 16-bit mono PCM, faded in and out so the cut does not click.
export function toWav(samples: Float32Array, sampleRate: number): Uint8Array {
  const headerBytes = 44;
  const dataBytes = samples.length * 2;
  const wav = new Uint8Array(headerBytes + dataBytes);
  const view = new DataView(wav.buffer);
  writeHeader(view, dataBytes, sampleRate);
  const fadeSamples = Math.max(1, Math.round((sampleRate * GUESS.clip.fadeMs) / 1000));
  samples.forEach((sample, i) => {
    const gain = Math.min(1, i / fadeSamples, (samples.length - 1 - i) / fadeSamples);
    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(headerBytes + i * 2, Math.round(clamped * gain * 32_767), true);
  });

  return wav;
}
