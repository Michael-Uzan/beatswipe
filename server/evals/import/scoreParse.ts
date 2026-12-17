import { type ImportedVideo, PARSE_RULE, type ParseRule } from '@beatswipe/shared';

import { normalizeForCompare } from '../../src/utils/text.utils';
import type { ImportScore, Label, Miss, RuleScore, Verdict } from './importEval.types';

function same(a: string, b: string): boolean {
  return normalizeForCompare(a) === normalizeForCompare(b);
}

function ratio(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 1000) / 1000;
}

function judge(result: ImportedVideo, label: Label): Verdict {
  const artistOk = same(result.artist, label.artist);
  const titleOk = same(result.title, label.title);

  return { result, label, artistOk, titleOk, bothOk: artistOk && titleOk };
}

function scoreByRule(verdicts: Verdict[]): Record<ParseRule, RuleScore> {
  const entries = Object.values(PARSE_RULE).map((rule) => {
    const ofRule = verdicts.filter((verdict) => verdict.result.rule === rule);
    const bothCorrect = ofRule.filter((verdict) => verdict.bothOk).length;

    return [rule, { count: ofRule.length, bothCorrect }];
  });

  return Object.fromEntries(entries) as Record<ParseRule, RuleScore>;
}

function toMiss(verdict: Verdict): Miss {
  const got = { artist: verdict.result.artist, title: verdict.result.title };
  const expected = { artist: verdict.label.artist, title: verdict.label.title };

  return { videoId: verdict.result.videoId, got, expected };
}

// Playlists share videos; each one counts once or it would weigh double.
function uniqueByVideoId(results: ImportedVideo[]): ImportedVideo[] {
  const byId = new Map(results.map((result) => [result.videoId, result]));

  return [...byId.values()];
}

export function scoreParse(allResults: ImportedVideo[], labels: Label[]): ImportScore {
  const results = uniqueByVideoId(allResults);
  const labelById = new Map(labels.map((label) => [label.videoId, label]));
  const unlabeled = results.filter((result) => !labelById.has(result.videoId)).length;
  const labeled = results.flatMap((result) => {
    const label = labelById.get(result.videoId);

    return label ? [{ result, label }] : [];
  });
  const nonSongs = labeled.filter((pair) => !pair.label.isSong).length;
  const verdicts = labeled
    .filter((pair) => pair.label.isSong)
    .map((pair) => judge(pair.result, pair.label));
  const songs = verdicts.length;
  const count = (keep: (verdict: Verdict) => boolean) => verdicts.filter(keep).length;
  const artistAccuracy = ratio(
    count((verdict) => verdict.artistOk),
    songs,
  );
  const titleAccuracy = ratio(
    count((verdict) => verdict.titleOk),
    songs,
  );
  const bothCorrect = ratio(
    count((verdict) => verdict.bothOk),
    songs,
  );
  const yearCoverage = ratio(
    count((verdict) => verdict.result.releaseYear !== null),
    songs,
  );
  const byRule = scoreByRule(verdicts);
  const misses = verdicts.filter((verdict) => !verdict.bothOk).map(toMiss);

  return {
    songs,
    nonSongs,
    unlabeled,
    artistAccuracy,
    titleAccuracy,
    bothCorrect,
    yearCoverage,
    byRule,
    misses,
  };
}
