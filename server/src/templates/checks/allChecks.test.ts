import { describe, expect, it } from 'vitest';

import { TOPIC } from '@beatswipe/shared';

import { CHECK_ID } from '../../consts/templates.consts';
import { SONG_CHECKS } from './allChecks';
import { contextOf, quizTrack } from './checks.fixtures';

const ANCHOR_CHECK_IDS = new Set<string>([
  CHECK_ID.anchorDuration,
  CHECK_ID.anchorYear,
  CHECK_ID.anchorSpan,
  CHECK_ID.anchorRate,
  CHECK_ID.anchorCount,
  CHECK_ID.anchorDistance,
]);

const SPARSE = Array.from({ length: 12 }, (_, index) =>
  quizTrack(index + 1, {
    year: 1970 + index * 4,
    durationSec: 150 + index * 15,
    rank: 100_000 * (index + 1),
  }),
);

describe('SONG_CHECKS', () => {
  it('a playlist with only years and lengths uses only release and stats topics', () => {
    const findings = SONG_CHECKS.flatMap((check) => check(contextOf(SPARSE)));
    const topics = new Set(findings.map((finding) => finding.topic));

    expect(findings.length).toBeGreaterThan(20);
    expect([...topics].sort()).toEqual([TOPIC.releaseHistory, TOPIC.songStats].sort());
  });

  it('an empty playlist gives no findings and no crash', () => {
    expect(SONG_CHECKS.flatMap((check) => check(contextOf([])))).toEqual([]);
  });

  it('song checks never pose as anchor cards', () => {
    const rich = SPARSE.map((track) => ({ ...track, album: track.title }));
    const ids = new Set(
      SONG_CHECKS.flatMap((check) => check(contextOf(rich))).map((finding) => finding.checkId),
    );

    expect(ids.has('titleTrack' as never)).toBe(false);
    expect(Object.keys(CHECK_ID)).not.toContain('titleTrack');
    expect([...ids].some((id) => ANCHOR_CHECK_IDS.has(id))).toBe(false);
  });
});
