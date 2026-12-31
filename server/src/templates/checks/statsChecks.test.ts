import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import { factsOf } from '../factsOf';
import { createRng } from '../../utils/random.utils';
import { renderCard } from '../render/renderCard';
import type { Finding } from '../../types/templates.types';
import { contextOf, quizTrack } from './checks.fixtures';
import { hiddenGem, longestShortest, mostPopular, popularDespiteAge } from './statsChecks';

function trueSwipe(findings: Finding[], checkId: string): Finding | undefined {
  return findings.find(
    (finding) =>
      finding.checkId === checkId &&
      finding.answer.format === CARD_FORMAT.swipe &&
      finding.answer.truth,
  );
}

function withLengths(lengths: number[]): ReturnType<typeof quizTrack>[] {
  return lengths.map((durationSec, index) => quizTrack(index + 1, { durationSec }));
}

function withRanks(ranks: number[]): ReturnType<typeof quizTrack>[] {
  return ranks.map((rank, index) => quizTrack(index + 1, { rank }));
}

describe('length checks', () => {
  it('longest is skipped when the runner-up is within 10 seconds', () => {
    const findings = longestShortest(contextOf(withLengths([300, 295, 200, 120])));

    expect(findings.some((finding) => finding.checkId === CHECK_ID.longest)).toBe(false);
    expect(trueSwipe(findings, CHECK_ID.shortest)?.trackNumbers).toEqual([4]);
  });

  it('the longest swipe states the length as m:ss', () => {
    const longest = trueSwipe(
      longestShortest(contextOf(withLengths([252, 180, 150, 61]))),
      CHECK_ID.longest,
    );

    expect(longest?.slots.value).toBe('4:12');
  });
});

describe('length reveals', () => {
  const tracks = [
    quizTrack(1, { title: 'X', durationSec: 213 }),
    quizTrack(2, { title: 'Y', durationSec: 376 }),
  ];

  function explanations(checkId: string, format: string, truth?: boolean): string[] {
    return longestShortest(contextOf(tracks))
      .filter((finding) => finding.checkId === checkId && finding.answer.format === format)
      .filter(({ answer }) => answer.format !== CARD_FORMAT.swipe || answer.truth === truth)
      .map(
        (finding) =>
          renderCard(finding, 'c', { tracks, rng: createRng('s'), anchors: [] }).reveal.explanation,
      );
  }

  it('a false longest swipe names the song that really is longest', () => {
    expect(explanations(CHECK_ID.longest, CARD_FORMAT.swipe, false)).toEqual([
      '"X" runs 3:33; the longest song here is "Y" at 6:16.',
    ]);
  });

  it('a true longest swipe does not repeat its own length', () => {
    expect(explanations(CHECK_ID.longest, CARD_FORMAT.swipe, true)).toEqual([
      '"Y" runs 6:16; the longest song here is this one.',
    ]);
  });

  it('a false shortest swipe names the song that really is shortest', () => {
    expect(explanations(CHECK_ID.shortest, CARD_FORMAT.swipe, false)).toEqual([
      '"Y" runs 6:16; the shortest song here is "X" at 3:33.',
    ]);
  });

  it('a true shortest swipe does not repeat its own length', () => {
    expect(explanations(CHECK_ID.shortest, CARD_FORMAT.swipe, true)).toEqual([
      '"X" runs 3:33; the shortest song here is this one.',
    ]);
  });

  it('the single-choice length reveal still lists the winner and every length', () => {
    const four = withLengths([252, 180, 150, 61]);
    const single = longestShortest(contextOf(four)).find(
      (finding) =>
        finding.checkId === CHECK_ID.longest && finding.answer.format === CARD_FORMAT.single,
    );
    const text =
      single &&
      renderCard(single, 'c', { tracks: four, rng: createRng('s'), anchors: [] }).reveal
        .explanation;

    expect(text).toMatch(/^"Song 1" — 4:12\. Lengths: .*"Song 4": 1:01/);
  });
});

describe('unknown durations', () => {
  it('a 0-second track means no longest or shortest claim', () => {
    expect(longestShortest(contextOf(withLengths([0, 300, 200, 120])))).toEqual([]);
  });
});

describe('popularity checks', () => {
  it('most popular is skipped when the next rank is within 20%', () => {
    expect(mostPopular(contextOf(withRanks([900_000, 800_000, 100_000])))).toEqual([]);
  });

  it('most popular and hidden gem pick clear winners', () => {
    const tracks = withRanks([900_000, 500_000, 400_000, 100_000]);

    expect(trueSwipe(mostPopular(contextOf(tracks)), CHECK_ID.mostPopular)?.trackNumbers).toEqual([
      1,
    ]);
    expect(trueSwipe(hiddenGem(contextOf(tracks)), CHECK_ID.hiddenGem)?.trackNumbers).toEqual([4]);
  });

  it('a zero rank is unknown, so no playlist-wide popularity claim is made', () => {
    const tracks = withRanks([0, 500_000, 400_000, 100_000]);

    expect(hiddenGem(contextOf(tracks))).toEqual([]);
    expect(mostPopular(contextOf(tracks))).toEqual([]);
  });

  it('a reissue-tagged track also blocks the extreme claims', () => {
    const tracks = withRanks([900_000, 500_000, 400_000, 100_000]);
    tracks[3] = quizTrack(4, { rank: 100_000, title: 'X (Remastered 2011)' });

    expect(hiddenGem(contextOf(tracks))).toEqual([]);
    expect(mostPopular(contextOf(tracks))).toEqual([]);
  });

  it('a re-recording is never the deep cut', () => {
    const tracks = [
      quizTrack(1, { rank: 900_000 }),
      quizTrack(2, { rank: 500_000 }),
      quizTrack(3, { rank: 400_000 }),
      quizTrack(4, { rank: 100_000, title: 'X (Synthesis)' }),
    ];
    const named = [...hiddenGem(contextOf(tracks)), ...mostPopular(contextOf(tracks))].flatMap(
      (finding) => finding.trackNumbers,
    );

    expect(named).not.toContain(4);
  });

  it('popular despite age needs a 10-year gap and a 20% rank gap', () => {
    const tracks = [
      quizTrack(1, { year: 1980, rank: 900_000 }),
      quizTrack(2, { year: 2010, rank: 300_000 }),
      quizTrack(3, { year: 2015, rank: 850_000 }),
    ];
    const findings = popularDespiteAge(contextOf(tracks));
    const pairs = findings.map((finding) => finding.trackNumbers.join('-'));

    // 1-3: ranks within 20%; 2-3: only 5 years apart.
    expect(pairs).toEqual(['1-2']);
    expect(trueSwipe(findings, CHECK_ID.popularDespiteAge)?.slots.years).toBe('30');
  });

  it("a true rank reveal doesn't repeat its own number", () => {
    const tracks = withRanks([900_000, 500_000, 400_000, 100_000]);
    const explain = (checkId: string, truth: boolean, check: typeof hiddenGem): string => {
      const found = check(contextOf(tracks)).find(
        (finding) =>
          finding.checkId === checkId &&
          finding.answer.format === CARD_FORMAT.swipe &&
          finding.answer.truth === truth,
      );
      if (!found) {
        throw new Error('no swipe');
      }

      return renderCard(found, 'c', { tracks, rng: createRng('s'), anchors: [] }).reveal
        .explanation;
    };

    expect(explain(CHECK_ID.hiddenGem, true, hiddenGem)).toContain('the lowest here.');
    expect(explain(CHECK_ID.hiddenGem, false, hiddenGem)).toMatch(/the lowest 100,000\./);
    expect(explain(CHECK_ID.mostPopular, true, mostPopular)).toContain('the highest here.');
    expect(explain(CHECK_ID.mostPopular, false, mostPopular)).toMatch(/the highest 900,000\./);
  });
});

describe('off-card winners', () => {
  const findings = longestShortest(contextOf(withLengths([300, 200, 190, 100])));

  function swipeOn(checkId: string, number: number): Finding | undefined {
    return findings.find(
      (finding) =>
        finding.checkId === checkId &&
        finding.answer.format === CARD_FORMAT.swipe &&
        finding.trackNumbers[0] === number,
    );
  }

  it.each([
    [CHECK_ID.longest, 1],
    [CHECK_ID.shortest, 4],
  ])('a false %s reveal declares the named winner’s length as shown', (checkId, winner) => {
    const finding = swipeOn(checkId, 2) as Finding;

    expect(factsOf(finding)).toContainEqual({ trackNumber: winner, key: FACT_KEY.length });
  });

  it('a true swipe names no other song, so declares nothing extra', () => {
    expect(swipeOn(CHECK_ID.longest, 1)?.extraFacts).toBeUndefined();
  });
});
