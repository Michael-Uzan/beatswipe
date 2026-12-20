import type { MATCH_STATUS, MATCH_VIA } from '../consts/match.consts';

export type MatchStatus = (typeof MATCH_STATUS)[keyof typeof MATCH_STATUS];

export type MatchVia = (typeof MATCH_VIA)[keyof typeof MATCH_VIA];
