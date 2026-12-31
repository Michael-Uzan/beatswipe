import { LANDMARK_GROUP } from '../../src/consts/place.consts';
import type { LandmarkSeed, Measure } from './places.types';
import { lengthOf } from './seed.utils';

const WIKI = 'https://en.wikipedia.org/wiki/';
const DOWNING: Measure = { amount: 217, unit: 'metre', url: `${WIKI}Downing_Street` };

export const STREET_SEEDS: LandmarkSeed[] = [
  lengthOf(LANDMARK_GROUP.streets, {
    id: 'champsElysees',
    qid: 'Q550',
    label: 'avenue des Champs-Élysées',
    name: 'the Champs-Élysées',
  }),
  lengthOf(LANDMARK_GROUP.streets, {
    id: 'abbeyRoad',
    qid: 'Q479469',
    label: 'Abbey Road',
    name: 'Abbey Road',
  }),
  lengthOf(LANDMARK_GROUP.streets, {
    id: 'oxfordStreet',
    qid: 'Q209714',
    label: 'Oxford Street',
    name: 'Oxford Street',
  }),
  lengthOf(LANDMARK_GROUP.streets, {
    id: 'regentStreet',
    qid: 'Q1123106',
    label: 'Regent Street',
    name: 'Regent Street',
  }),
  lengthOf(LANDMARK_GROUP.streets, {
    id: 'carnabyStreet',
    qid: 'Q38778',
    label: 'Carnaby Street',
    name: 'Carnaby Street',
  }),
  lengthOf(
    LANDMARK_GROUP.streets,
    { id: 'downingStreet', qid: 'Q192687', label: 'Downing Street', name: 'Downing Street' },
    { typed: DOWNING, notWalkable: true },
  ),
  lengthOf(
    LANDMARK_GROUP.streets,
    { id: 'theMall', qid: 'Q842930', label: 'The Mall', name: 'The Mall in London' },
    { typed: { amount: 0.5, unit: 'nauticalMile', url: `${WIKI}The_Mall,_London` } },
  ),
  lengthOf(
    LANDMARK_GROUP.streets,
    { id: 'portobelloRoad', qid: 'Q1813941', label: 'Portobello Road', name: 'Portobello Road' },
    { typed: { amount: 1.72, unit: 'kilometre', url: `${WIKI}Portobello_Road` } },
  ),
  lengthOf(
    LANDMARK_GROUP.streets,
    { id: 'royalMile', qid: 'Q852908', label: 'Royal Mile', name: 'the Royal Mile in Edinburgh' },
    { typed: { amount: 1.609, unit: 'kilometre', url: `${WIKI}Royal_Mile` } },
  ),
  lengthOf(
    LANDMARK_GROUP.streets,
    {
      id: 'princesStreet',
      qid: 'Q1548664',
      label: 'Princes Street',
      name: 'Princes Street in Edinburgh',
    },
    { typed: { amount: 1.2, unit: 'kilometre', url: `${WIKI}Princes_Street` } },
  ),
  lengthOf(
    LANDMARK_GROUP.streets,
    {
      id: 'graftonStreet',
      qid: 'Q135501',
      label: 'Grafton Street',
      name: 'Grafton Street in Dublin',
    },
    { typed: { amount: 500, unit: 'metre', url: `${WIKI}Grafton_Street` } },
  ),
  lengthOf(LANDMARK_GROUP.streets, {
    id: 'laRambla',
    qid: 'Q850593',
    label: 'La Rambla',
    name: 'La Rambla in Barcelona',
  }),
  lengthOf(LANDMARK_GROUP.streets, {
    id: 'rueDeRivoli',
    qid: 'Q141747',
    label: 'rue de Rivoli',
    name: 'the Rue de Rivoli',
  }),
  lengthOf(
    LANDMARK_GROUP.streets,
    {
      id: 'viaDelCorso',
      qid: 'Q958299',
      label: 'via del Corso',
      name: 'the Via del Corso in Rome',
    },
    { alsoFound: [{ amount: 1.5, unit: 'kilometre', url: `${WIKI}Via_del_Corso` }] },
  ),
  lengthOf(
    LANDMARK_GROUP.streets,
    {
      id: 'unterDenLinden',
      qid: 'Q160899',
      label: 'Unter den Linden',
      name: 'Unter den Linden in Berlin',
    },
    { typed: { amount: 1480, unit: 'metre', url: `${WIKI}Unter_den_Linden` } },
  ),
  lengthOf(LANDMARK_GROUP.streets, {
    id: 'kurfurstendamm',
    qid: 'Q160272',
    label: 'Kurfürstendamm',
    name: 'the Kurfürstendamm in Berlin',
  }),
  lengthOf(LANDMARK_GROUP.streets, {
    id: 'nevskyProspect',
    qid: 'Q382500',
    label: 'Nevsky Prospect',
    name: 'Nevsky Prospect',
  }),
  lengthOf(LANDMARK_GROUP.streets, {
    id: 'fifthAvenue',
    qid: 'Q109858',
    label: 'Fifth Avenue',
    name: 'Fifth Avenue',
  }),
  lengthOf(LANDMARK_GROUP.streets, {
    id: 'wallStreet',
    qid: 'Q11690',
    label: 'Wall Street',
    name: 'Wall Street',
  }),
  lengthOf(
    LANDMARK_GROUP.streets,
    {
      id: 'hollywoodBoulevard',
      qid: 'Q868616',
      label: 'Hollywood Boulevard',
      name: 'Hollywood Boulevard',
    },
    { typed: { amount: 6.4, unit: 'mile', url: `${WIKI}Hollywood_Boulevard` } },
  ),
  lengthOf(LANDMARK_GROUP.streets, {
    id: 'lasVegasStrip',
    qid: 'Q745608',
    label: 'Las Vegas Strip',
    name: 'the Las Vegas Strip',
  }),
];
