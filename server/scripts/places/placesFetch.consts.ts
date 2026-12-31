export const METRES_PER_UNIT = {
  metre: 1,
  centimetre: 0.01,
  kilometre: 1000,
  foot: 0.3048,
  mile: 1609.344,
  nauticalMile: 1852,
} as const;

export type LengthUnit = keyof typeof METRES_PER_UNIT;

export const WIKIDATA_UNITS: Record<string, LengthUnit> = {
  Q11573: 'metre',
  Q174728: 'centimetre',
  Q828224: 'kilometre',
  Q3710: 'foot',
  Q253276: 'mile',
  Q93318: 'nauticalMile',
};

export const PROPERTY = { length: 'P2043', height: 'P2048', coordinates: 'P625' } as const;

export const DROP_REASON = { ferry: 'ferry or train', noRoute: 'no route' } as const;

export const DRIVING_MODE = 'driving';

export const NOT_WALKABLE = 'not walkable end to end';
