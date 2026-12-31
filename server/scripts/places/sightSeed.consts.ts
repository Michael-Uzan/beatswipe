import { LANDMARK_GROUP, SPACE_ID } from '../../src/consts/place.consts';
import type { LandmarkGroup } from '../../src/types/place.types';
import type { LandmarkSeed, Measure } from './places.types';

const WIKI = 'https://en.wikipedia.org/wiki/';

function sight(
  group: LandmarkGroup,
  id: string,
  name: string,
  typed: Measure,
  note?: string,
): LandmarkSeed {
  const seed = { id, group, name, typed };

  return note ? { ...seed, note } : seed;
}

function stadium(id: string, name: string, typed: Measure, note?: string): LandmarkSeed {
  return sight(LANDMARK_GROUP.stadiums, id, name, typed, note);
}

// Pitch lengths, and how far away sound in space would start.
export const SIGHT_SEEDS: LandmarkSeed[] = [
  stadium(
    'wembleyStadium',
    'Wembley Stadium',
    { amount: 105, unit: 'metre', url: `${WIKI}Wembley_Stadium` },
    'The page gives 115 x 74 yd, which is 105 x 68 m.',
  ),
  stadium('maracana', 'the Maracanã', {
    amount: 105,
    unit: 'metre',
    url: `${WIKI}Maracan%C3%A3_Stadium`,
  }),
  stadium('campNou', 'the Camp Nou', { amount: 105, unit: 'metre', url: `${WIKI}Camp_Nou` }),
  stadium(
    'stadeDeFrance',
    'the Stade de France',
    { amount: 119, unit: 'metre', url: `${WIKI}Stade_de_France` },
    'The page gives 119 x 75 m, more than the usual 105 m football pitch.',
  ),
  stadium(
    'roseBowl',
    'the Rose Bowl',
    { amount: 109.75, unit: 'metre', url: `${WIKI}Rose_Bowl_(stadium)` },
    'American football field, end zones included.',
  ),
  stadium('teddyStadium', 'Teddy Stadium in Jerusalem', {
    amount: 105,
    unit: 'metre',
    url: `${WIKI}Teddy_Stadium`,
  }),
  sight(
    LANDMARK_GROUP.space,
    SPACE_ID.moon,
    'the Moon',
    { amount: 384_400, unit: 'kilometre', url: 'https://science.nasa.gov/moon/facts/' },
    'Average distance from Earth.',
  ),
  sight(
    LANDMARK_GROUP.space,
    SPACE_ID.iss,
    'the International Space Station',
    {
      amount: 250,
      unit: 'mile',
      url: 'https://www.nasa.gov/learning-resources/for-kids-and-students/what-is-the-international-space-station-grades-5-8/',
    },
    'Average altitude; ESA gives a range of 370-460 km.',
  ),
];
