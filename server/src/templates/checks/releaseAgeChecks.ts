import { TOPIC } from '@beatswipe/shared';

import { TEMPLATES } from '../../config/templates.config';
import { CHECK_ID, DIFFICULTY, FACT_KEY } from '../../consts/templates.consts';
import type { CheckContext, CheckId, Finding } from '../../types/templates.types';
import type { DatedTrack, SongFindingInput } from './checks.utils';
import {
  datedTracks,
  singleAnswer,
  songFinding,
  swipeAnswer,
  trackLabel,
  yearsText,
} from './checks.utils';

type Generation = (typeof TEMPLATES.release.generations)[number];

function releaseBase(
  checkId: CheckId,
  tracks: DatedTrack[],
): Omit<SongFindingInput, 'answer' | 'slots'> {
  return { checkId, topic: TOPIC.releaseHistory, tracks, usedFacts: [FACT_KEY.year] };
}

function ageClause(year: number, age: number): string {
  if (age === 0) {
    return 'came out this year';
  }

  return `came out in ${String(year)}, so it is about ${yearsText(age)} old`;
}

// Release month is unknown, so ages next to the legal age could go either way.
export function ageAnchorLegal(ctx: CheckContext): Finding[] {
  const { drinkingAgeUs, legalAgeSkipYears } = TEMPLATES.release;

  return datedTracks(ctx.tracks).flatMap((track) => {
    const age = ctx.currentYear - track.year;
    if (Math.abs(age - drinkingAgeUs) <= legalAgeSkipYears) {
      return [];
    }
    const slots = {
      track: trackLabel(track),
      legalAge: String(drinkingAgeUs),
      ageClause: ageClause(track.year, age),
    };

    return [
      songFinding({
        ...releaseBase(CHECK_ID.ageAnchorLegal, [track]),
        answer: swipeAnswer(age > drinkingAgeUs),
        slots,
      }),
    ];
  });
}

function nearEdge(year: number, generation: Generation): boolean {
  const skip = TEMPLATES.release.generationEdgeSkipYears;

  return Math.abs(year - generation.from) <= skip || Math.abs(year - (generation.to + 1)) <= skip;
}

function rangeOf(item: Generation): string {
  return `${item.name} ${item.from}–${item.to}`;
}

function distanceTo(year: number, generation: Generation): number {
  return year < generation.from ? generation.from - year : year - generation.to;
}

export function generation(ctx: CheckContext): Finding[] {
  const { generations } = TEMPLATES.release;
  const nearMax = TEMPLATES.falseShift.near.years[1];
  const singleSlots = (track: DatedTrack): Record<string, string> => ({
    track: trackLabel(track),
    generationYears: generations.map(rangeOf).join(', '),
  });

  return datedTracks(ctx.tracks).flatMap((track) => {
    const own = generations.find((item) => track.year >= item.from && track.year <= item.to);
    if (!own || generations.some((item) => nearEdge(track.year, item))) {
      return [];
    }
    const base = releaseBase(CHECK_ID.generation, [track]);
    const swipes = generations.map((item) =>
      songFinding({
        ...base,
        answer: swipeAnswer(item === own),
        claimFrom: item.from,
        slots: {
          track: trackLabel(track),
          generation: item.name,
          generationYears: `${item.from}–${item.to}`,
        },
        difficulty:
          item !== own && distanceTo(track.year, item) <= nearMax
            ? DIFFICULTY.near
            : DIFFICULTY.obvious,
      }),
    );
    const wrong = generations.filter((item) => item !== own).map((item) => item.name);
    const answer = singleAnswer(own.name, wrong, ctx.rng);
    const single = answer ? [songFinding({ ...base, answer, slots: singleSlots(track) })] : [];

    return [...swipes, ...single];
  });
}
