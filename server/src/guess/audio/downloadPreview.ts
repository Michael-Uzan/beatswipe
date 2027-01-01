import { GUESS } from '../../config/guess.config';
import { HTTP_STATUS } from '../../consts/http.consts';

function isPreviewUrl(url: string): boolean {
  const parsed = URL.parse(url);
  if (parsed === null) {
    return false;
  }

  return parsed.protocol === 'https:' && parsed.hostname.endsWith(GUESS.preview.hostSuffix);
}

async function readCapped(body: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  let total = 0;
  // Leaving the loop by a throw cancels the stream.
  for await (const chunk of body) {
    total += chunk.byteLength;
    if (total > GUESS.preview.maxBytes) {
      throw new Error('preview too large');
    }
    chunks.push(chunk);
  }

  return new Uint8Array(Buffer.concat(chunks));
}

async function request(url: string, fetchFn: typeof fetch): Promise<Uint8Array> {
  const signal = AbortSignal.timeout(GUESS.preview.timeoutMs);
  const response = await fetchFn(url, { redirect: 'error', signal });
  if (response.status !== HTTP_STATUS.ok || response.body === null) {
    throw new Error('preview not available');
  }

  return readCapped(response.body);
}

// No url and no cause in any error: preview urls carry access tokens.
export async function downloadPreview(url: string, fetchFn: typeof fetch): Promise<Uint8Array> {
  if (!isPreviewUrl(url)) {
    throw new Error('preview url not allowed');
  }

  try {
    return await request(url, fetchFn);
  } catch {
    throw new Error('preview download failed');
  }
}
