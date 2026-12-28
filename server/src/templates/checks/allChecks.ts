import type { Check } from '../../types/templates.types';
import { parentSiblings } from './ageGapChecks';
import { artistMost, sameAlbum } from './albumChecks';
import { wordListMention } from './chorusWordChecks';
import { fillBlank, sharedBlank, whichChorus } from './chorusChecks';
import { basedOn, isCover, whichIsCover } from './coverChecks';
import { footballTeamWriters, manyWriters, sameProducer, wroteAlone } from './creditChecks';
import { sharedWriter } from './sharedWriterChecks';
import { minorMajor, relativeKeys, sharedKey, tuningNote, whichKey } from './keyChecks';
import { ageAnchorLegal, generation } from './releaseAgeChecks';
import { decadeSong, oldestNewest, orderOfThree, tenYearsLater } from './releaseOrderChecks';
import { hiddenGem, longestShortest, mostPopular, popularDespiteAge } from './statsChecks';
import { cprTempo, dancefloorStops, djMix, houseTempo, runTempo } from './tempoChecks';

export const SONG_CHECKS: readonly Check[] = [
  oldestNewest,
  orderOfThree,
  tenYearsLater,
  decadeSong,
  ageAnchorLegal,
  parentSiblings,
  generation,
  minorMajor,
  whichKey,
  runTempo,
  cprTempo,
  houseTempo,
  djMix,
  dancefloorStops,
  sharedKey,
  relativeKeys,
  tuningNote,
  manyWriters,
  footballTeamWriters,
  wroteAlone,
  sameProducer,
  sharedWriter,
  isCover,
  whichIsCover,
  basedOn,
  whichChorus,
  fillBlank,
  sharedBlank,
  wordListMention,
  longestShortest,
  mostPopular,
  hiddenGem,
  popularDespiteAge,
  sameAlbum,
  artistMost,
];
