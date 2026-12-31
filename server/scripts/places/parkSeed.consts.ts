import { LANDMARK_GROUP } from '../../src/consts/place.consts';
import type { LandmarkSeed } from './places.types';
import { lengthOf } from './seed.utils';

const WIKI = 'https://en.wikipedia.org/wiki/';

export const PARK_SEEDS: LandmarkSeed[] = [
  lengthOf(
    LANDMARK_GROUP.parks,
    { id: 'grandCanyon', qid: 'Q118841', label: 'Grand Canyon', name: 'the Grand Canyon' },
    { notWalkable: true },
  ),
  lengthOf(
    LANDMARK_GROUP.parks,
    { id: 'centralPark', qid: 'Q160409', label: 'Central Park', name: 'Central Park' },
    { typed: { amount: 2.5, unit: 'mile', url: `${WIKI}Central_Park` } },
  ),
  lengthOf(
    LANDMARK_GROUP.parks,
    { id: 'goldenGatePark', qid: 'Q635559', label: 'Golden Gate Park', name: 'Golden Gate Park' },
    {
      typed: { amount: 3, unit: 'mile', url: `${WIKI}Golden_Gate_Park` },
      note: 'The page says "over three miles".',
    },
  ),
  lengthOf(
    LANDMARK_GROUP.parks,
    {
      id: 'yellowstone',
      qid: 'Q351',
      label: 'Yellowstone National Park',
      name: 'Yellowstone National Park, north to south',
    },
    {
      typed: { amount: 63, unit: 'mile', url: `${WIKI}Yellowstone_National_Park` },
      notWalkable: true,
    },
  ),
  lengthOf(
    LANDMARK_GROUP.parks,
    {
      id: 'samariaGorge',
      qid: 'Q1128366',
      label: 'Samariá Gorge National Park',
      name: 'the Samariá Gorge in Crete',
    },
    { typed: { amount: 16, unit: 'kilometre', url: `${WIKI}Samaria_Gorge` } },
  ),
  lengthOf(
    LANDMARK_GROUP.parks,
    {
      id: 'ramonCrater',
      qid: 'Q1274674',
      label: 'Makhtesh Ramon National Park',
      name: 'the Ramon Crater',
    },
    { typed: { amount: 40, unit: 'kilometre', url: `${WIKI}Makhtesh_Ramon` }, notWalkable: true },
  ),
  lengthOf(
    LANDMARK_GROUP.parks,
    { id: 'verdonGorge', qid: 'Q687057', label: 'Verdon Gorge', name: 'the Verdon Gorge' },
    { notWalkable: true },
  ),
  lengthOf(
    LANDMARK_GROUP.parks,
    {
      id: 'taraCanyon',
      qid: 'Q2574575',
      label: 'Tara River Canyon',
      name: 'the Tara River Canyon',
    },
    { notWalkable: true },
  ),
  lengthOf(
    LANDMARK_GROUP.parks,
    { id: 'lochNess', qid: 'Q49650', label: 'Loch Ness', name: 'Loch Ness' },
    { typed: { amount: 37, unit: 'kilometre', url: `${WIKI}Loch_Ness` }, notWalkable: true },
  ),
  lengthOf(
    LANDMARK_GROUP.parks,
    {
      id: 'blydeCanyon',
      qid: 'Q886892',
      label: 'Blyde River Canyon',
      name: 'the Blyde River Canyon',
    },
    {
      typed: { amount: 26, unit: 'kilometre', url: `${WIKI}Blyde_River_Canyon` },
      notWalkable: true,
    },
  ),
  lengthOf(
    LANDMARK_GROUP.parks,
    {
      id: 'waimeaCanyon',
      qid: 'Q7960119',
      label: 'Waimea Canyon State Park',
      name: 'Waimea Canyon in Hawaii',
    },
    {
      typed: { amount: 10, unit: 'mile', url: `${WIKI}Waimea_Canyon_State_Park` },
      note: 'The page says "approximately 10 miles".',
      notWalkable: true,
    },
  ),
];
