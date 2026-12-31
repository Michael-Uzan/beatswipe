import { PLACES_FETCH } from './placesFetch.config';
import { METRES_PER_UNIT, WIKIDATA_UNITS, type LengthUnit } from './placesFetch.consts';
import type { WikidataClaim } from './placesFetch.schemas';
import type { Claim } from './places.types';

export function toMetres(amount: number, unit: LengthUnit): number {
  return Math.round(amount * METRES_PER_UNIT[unit] * 100) / 100;
}

export function toClaims(claims: WikidataClaim[]): Claim[] {
  return claims.flatMap((claim) => {
    const value = claim.mainsnak.datavalue?.value;
    if (claim.rank === 'deprecated' || !value) {
      return [];
    }
    const unitId = value.unit.split('/').pop() ?? '';
    const unit = WIKIDATA_UNITS[unitId];
    if (!unit) {
      throw new Error(`unknown length unit ${unitId}`);
    }
    const metres = toMetres(Number(value.amount), unit);
    const preferred = claim.rank === 'preferred';

    return [{ metres, preferred }];
  });
}

export function chooseClaim(claims: Claim[]): number | null {
  const best = claims.find((claim) => claim.preferred) ?? claims[0];

  return best?.metres ?? null;
}

export function lengthFlags(found: number[]): string[] {
  const sorted = [...new Set(found)].sort((a, b) => a - b);
  const shortest = sorted[0] ?? 0;
  const longest = sorted.at(-1) ?? 0;
  if (longest <= shortest * (1 + PLACES_FETCH.lengthDisagreement)) {
    return [];
  }
  const listed = sorted.map((metres) => `${metres} m`).join(', ');

  return [`Lengths found differ by more than 5%: ${listed}.`];
}
