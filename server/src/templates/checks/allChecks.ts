import type { Check } from '../../types/templates.types';
import { artistMost, sameAlbum, titleTrack } from './albumChecks';
import { fewWords, mostLove, wordListMention } from './chorusWordChecks';
import { fillBlank, sharedBlank, whichChorus } from './chorusChecks';
import { basedOn, isCover, whichIsCover } from './coverChecks';
import {
  footballTeamWriters,
  manyWriters,
  sameProducer,
  sharedWriter,
  wroteAlone,
} from './creditChecks';
import { minorMajor, relativeKeys, sharedKey, tuningNote, whichKey } from './keyChecks';
import { ageAnchorLegal, generation, parentSiblings } from './releaseAgeChecks';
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
  fewWords,
  mostLove,
  longestShortest,
  mostPopular,
  hiddenGem,
  popularDespiteAge,
  sameAlbum,
  titleTrack,
  artistMost,
];
