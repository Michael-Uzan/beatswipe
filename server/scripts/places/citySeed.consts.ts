import { PLACE_REGION } from '../../src/consts/place.consts';
import type { PlaceRegion } from '../../src/types/place.types';
import { COUNTRY } from './country.consts';
import type { CitySeed } from './places.types';

interface CapitalQuery {
  region: PlaceRegion;
  where: string;
  // Set where the query's ?country is not one (US states).
  country?: string;
}

export const CAPITAL_QUERIES: CapitalQuery[] = [
  { region: PLACE_REGION.europe, where: '?country wdt:P31 wd:Q3624078 ; wdt:P30 wd:Q46 .' },
  { region: PLACE_REGION.usa, where: '?country wdt:P31 wd:Q35657 .', country: COUNTRY.usa },
  { region: PLACE_REGION.southAmerica, where: '?country wdt:P31 wd:Q3624078 ; wdt:P30 wd:Q18 .' },
];

export const EXCLUDED_CAPITALS = [
  'Q3640', // Ankara: in Asia
  'Q1520', // Astana: in Asia
  'Q994', // Tbilisi: in Asia
  'Q9248', // Baku: in Asia
  'Q1953', // Yerevan: in Asia
  'Q237', // Vatican City: inside Rome, so trips between them are silly
  // Removed in the places review.
  'Q1863', // Andorra la Vella
  'Q1780', // Bratislava
  'Q239', // Brussels
  'Q21197', // Chișinău
  'Q437', // Ljubljana
  'Q585', // Oslo
  'Q23564', // Podgorica
  'Q25270', // Pristina
  'Q1764', // Reykjavík
  'Q11194', // Sarajevo
  'Q384', // Skopje
  'Q1770', // Tallinn
  'Q19689', // Tirana
  'Q1844', // Vaduz
  'Q23800', // Valletta
  'Q216', // Vilnius
  'Q1435', // Zagreb
  'Q28206', // Augusta
  'Q28218', // Baton Rouge
  'Q37066', // Bismarck
  'Q35775', // Boise
  'Q40881', // Carson City
  'Q39042', // Cheyenne
  'Q28249', // Concord
  'Q39709', // Des Moines
  'Q40747', // Pierre
  'Q18383', // Providence
  'Q23337', // Salt Lake City
  'Q38555', // Santa Fe
  'Q37043', // Tallahassee
  'Q41057', // Topeka
  'Q25330', // Trenton
  'Q2933', // Asunción
  'Q2841', // Bogotá
  'Q1533', // Caracas
  'Q2900', // Quito
  'Q2907', // Sucre
];

export const EXTRA_CITIES: { region: PlaceRegion; cities: Required<CitySeed>[] }[] = [
  {
    region: PLACE_REGION.usa,
    cities: [
      { qid: 'Q61', label: 'Washington, D.C.', country: COUNTRY.usa },
      { qid: 'Q60', label: 'New York City', country: COUNTRY.usa },
    ],
  },
  {
    region: PLACE_REGION.southAmerica,
    cities: [
      { qid: 'Q174', label: 'São Paulo', country: COUNTRY.brazil },
      { qid: 'Q8678', label: 'Rio de Janeiro', country: COUNTRY.brazil },
      { qid: 'Q36947', label: 'Salvador', country: COUNTRY.brazil },
      { qid: 'Q43509', label: 'Guayaquil', country: COUNTRY.ecuador },
      { qid: 'Q5582862', label: 'Cusco', country: COUNTRY.peru },
      { qid: 'Q171632', label: 'Maracaibo', country: COUNTRY.venezuela },
    ],
  },
  {
    region: PLACE_REGION.israel,
    cities: [
      { qid: 'Q1218', label: 'Jerusalem', country: COUNTRY.israel },
      { qid: 'Q33935', label: 'Tel Aviv', country: COUNTRY.israel },
    ],
  },
];

export const CITY_NAMES: Record<string, string> = {
  Q61: 'Washington',
  Q60: 'New York',
};

export const FAMOUS_CITIES = [
  'London',
  'Paris',
  'Rome',
  'Berlin',
  'Madrid',
  'Amsterdam',
  'New York',
  'Washington',
  'Boston',
  'Buenos Aires',
  'Rio de Janeiro',
  'Tel Aviv',
];
