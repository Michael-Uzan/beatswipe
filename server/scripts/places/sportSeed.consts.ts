import { LANDMARK_GROUP } from '../../src/consts/place.consts';
import type { LandmarkSeed, Measure } from './places.types';

type Named = Pick<LandmarkSeed, 'name' | 'repeat'>;

// Sizes are typed from the governing body's own rules; each was read there.
function sport(id: string, named: Named, typed: Measure, note?: string): LandmarkSeed {
  const seed = { id, group: LANDMARK_GROUP.sports, ...named, typed };

  return note ? { ...seed, note } : seed;
}

export const SPORT_SEEDS: LandmarkSeed[] = [
  sport(
    'runningTrack',
    { name: 'a running track', repeat: { one: 'lap of', many: 'laps of' } },
    {
      amount: 400,
      unit: 'metre',
      url: 'https://www.uka.org.uk/wp-content/uploads/2026/03/UKA_RulesForCompetition_1st-April2026_V1.pdf',
    },
    'Source is UK Athletics (rule 14.1): the World Athletics site refuses automated fetches.',
  ),
  sport(
    'basketballCourt',
    { name: 'a basketball court' },
    {
      amount: 28,
      unit: 'metre',
      url: 'https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-v1-1.pdf',
    },
  ),
  sport(
    'soccerField',
    { name: 'a soccer field' },
    {
      amount: 105,
      unit: 'metre',
      url: 'https://digitalhub.fifa.com/m/636f5c9c6f29771f/original/FWC2026_regulations_EN.pdf',
    },
    'World Cup pitch size; the Laws of the Game allow 100-110 m for internationals.',
  ),
  sport(
    'footballField',
    { name: 'an American football field' },
    {
      amount: 360,
      unit: 'foot',
      url: 'https://static.www.nfl.com/image/upload/fl_attachment/league/tqivdkzt9mu6wdgsh1ku.pdf',
    },
  ),
  sport(
    'hockeyRink',
    { name: 'an ice hockey rink' },
    {
      amount: 60,
      unit: 'metre',
      url: 'https://content-delivery-api.iihf.com/media/urwiu40k/iihf-official-rule-book-2026-27.pdf',
    },
  ),
  sport(
    'tennisCourt',
    { name: 'a tennis court' },
    {
      amount: 23.77,
      unit: 'metre',
      url: 'https://www.usta.com/content/dam/usta/coach-organize/content-fragments/resource-library/assets/pdfs/friend-at-court.pdf',
    },
    'Source is the US federation printing the ITF rules: the ITF site refuses automated fetches.',
  ),
  sport(
    'volleyballCourt',
    { name: 'a volleyball court' },
    {
      amount: 18,
      unit: 'metre',
      url: 'https://www.fivb.com/wp-content/uploads/2025/06/FIVB-Volleyball_Rules2025_2028-FR-v04.pdf',
    },
  ),
  sport(
    'baseballBases',
    {
      name: 'a baseball diamond',
      repeat: { one: 'trip around the bases of', many: 'trips around the bases of' },
    },
    {
      amount: 360,
      unit: 'foot',
      url: 'https://mktg.mlbstatic.com/mlb/official-information/2026-official-baseball-rules.pdf',
    },
  ),
];
