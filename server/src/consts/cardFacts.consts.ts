import { MEASURE_UNIT } from './anchor.consts';
import { CHECK_ID, FACT_KEY } from './templates.consts';
import type { MeasureUnit } from '../types/anchor.types';
import type { CheckId, FactKey } from '../types/templates.types';

const { year, tempo, key, length, chorus, rank, album, artist, writers, basedOn } = FACT_KEY;

export const ANCHOR_CHECK_IDS: readonly CheckId[] = [
  CHECK_ID.anchorDuration,
  CHECK_ID.anchorYear,
  CHECK_ID.anchorSpan,
  CHECK_ID.anchorRate,
  CHECK_ID.anchorCount,
  CHECK_ID.anchorDistance,
];

// Anchor checks are [] on purpose: their facts come from the measure (usedFacts).
// What each check reveals about its songs: a did-you-know must not repeat these.
export const CHECK_FACTS: Record<CheckId, readonly FactKey[]> = {
  [CHECK_ID.oldest]: [year],
  [CHECK_ID.newest]: [year],
  [CHECK_ID.orderOfThree]: [year],
  [CHECK_ID.tenYearsLater]: [year],
  [CHECK_ID.decadeSong]: [year],
  [CHECK_ID.ageAnchorLegal]: [year],
  [CHECK_ID.parent]: [year],
  [CHECK_ID.siblings]: [year],
  [CHECK_ID.generation]: [year],
  [CHECK_ID.minorMajor]: [key],
  [CHECK_ID.whichKey]: [key],
  [CHECK_ID.runTempo]: [tempo],
  [CHECK_ID.cprTempo]: [tempo],
  [CHECK_ID.houseTempo]: [tempo],
  [CHECK_ID.djMix]: [tempo],
  [CHECK_ID.dancefloorStops]: [tempo],
  [CHECK_ID.sharedKey]: [key],
  [CHECK_ID.relativeKeys]: [key],
  [CHECK_ID.tuningNote]: [key],
  [CHECK_ID.manyWriters]: [writers],
  [CHECK_ID.footballTeamWriters]: [writers],
  [CHECK_ID.wroteAlone]: [writers],
  [CHECK_ID.sameProducer]: [writers],
  [CHECK_ID.sharedWriter]: [writers],
  [CHECK_ID.isCover]: [basedOn],
  [CHECK_ID.whichIsCover]: [basedOn],
  [CHECK_ID.basedOn]: [basedOn],
  [CHECK_ID.whichChorus]: [chorus],
  [CHECK_ID.fillBlank]: [chorus],
  [CHECK_ID.sharedBlank]: [chorus],
  [CHECK_ID.wordListMention]: [chorus],
  [CHECK_ID.longest]: [length],
  [CHECK_ID.shortest]: [length],
  [CHECK_ID.mostPopular]: [rank],
  [CHECK_ID.hiddenGem]: [rank],
  [CHECK_ID.popularDespiteAge]: [rank, year],
  [CHECK_ID.sameAlbum]: [album],
  [CHECK_ID.artistMost]: [artist],
  [CHECK_ID.anchorDuration]: [],
  [CHECK_ID.anchorYear]: [],
  [CHECK_ID.anchorSpan]: [],
  [CHECK_ID.anchorRate]: [],
  [CHECK_ID.anchorCount]: [],
  [CHECK_ID.anchorDistance]: [],
};

// The song fact an anchor comparison is built on.
export const MEASURE_FACT: Record<MeasureUnit, FactKey> = {
  [MEASURE_UNIT.seconds]: length,
  [MEASURE_UNIT.wholeMinutes]: length,
  [MEASURE_UNIT.soundMetres]: length,
  [MEASURE_UNIT.walkingMetres]: length,
  [MEASURE_UNIT.year]: year,
  [MEASURE_UNIT.yearsOld]: year,
  [MEASURE_UNIT.yearsApart]: year,
  [MEASURE_UNIT.bpm]: tempo,
  [MEASURE_UNIT.writers]: writers,
};
