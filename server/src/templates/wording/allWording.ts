import type { AnchorWordingTable, WordingTable } from '../../types/templates.types';
import { ANCHOR_CREDITS_WORDING } from './anchorCredits.wording.consts';
import { ANCHOR_DISTANCE_WORDING } from './anchorDistance.wording.consts';
import { ANCHOR_LENGTH_WORDING } from './anchorLength.wording.consts';
import { ANCHOR_SPAN_WORDING } from './anchorSpan.wording.consts';
import { COVERS_WORDING } from './covers.wording.consts';
import { CREDITS_WORDING } from './credits.wording.consts';
import { LYRICS_WORDING } from './lyrics.wording.consts';
import { RELEASE_WORDING } from './release.wording.consts';
import { STATS_WORDING } from './stats.wording.consts';
import { THEORY_WORDING } from './theory.wording.consts';

export const SONG_WORDING: WordingTable = {
  ...RELEASE_WORDING,
  ...THEORY_WORDING,
  ...CREDITS_WORDING,
  ...COVERS_WORDING,
  ...LYRICS_WORDING,
  ...STATS_WORDING,
};

export const ANCHOR_WORDING: AnchorWordingTable = {
  ...ANCHOR_LENGTH_WORDING,
  ...ANCHOR_SPAN_WORDING,
  ...ANCHOR_CREDITS_WORDING,
  ...ANCHOR_DISTANCE_WORDING,
};
