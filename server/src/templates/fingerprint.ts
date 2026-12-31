import type { FingerprintSource } from '../types/templates.types';

// Same fact about the same songs = same card, whatever the wording or track order.
export function fingerprintOf(finding: FingerprintSource): string {
  const isrcs = [...finding.trackIsrcs].sort().join(',');

  const base = `${finding.checkId}|${isrcs}|${finding.anchorId ?? '-'}`;

  return finding.subject ? `${base}|${finding.subject}` : base;
}
