import type { PARSE_RULE } from '../consts/parseRule.consts';

export type ParseRule = (typeof PARSE_RULE)[keyof typeof PARSE_RULE];
