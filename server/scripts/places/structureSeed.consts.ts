import { LANDMARK_GROUP } from '../../src/consts/place.consts';
import type { LandmarkSeed } from './places.types';
import { heightOf, lengthOf } from './seed.utils';

const WIKI = 'https://en.wikipedia.org/wiki/';

export const STRUCTURE_SEEDS: LandmarkSeed[] = [
  lengthOf(LANDMARK_GROUP.bridges, {
    id: 'goldenGateBridge',
    qid: 'Q44440',
    label: 'Golden Gate Bridge',
    name: 'the Golden Gate Bridge',
  }),
  lengthOf(
    LANDMARK_GROUP.bridges,
    { id: 'brooklynBridge', qid: 'Q125006', label: 'Brooklyn Bridge', name: 'the Brooklyn Bridge' },
    { alsoFound: [{ amount: 6016, unit: 'foot', url: `${WIKI}Brooklyn_Bridge` }] },
  ),
  lengthOf(
    LANDMARK_GROUP.bridges,
    { id: 'towerBridge', qid: 'Q83125', label: 'Tower Bridge', name: 'Tower Bridge' },
    { alsoFound: [{ amount: 940, unit: 'foot', url: `${WIKI}Tower_Bridge` }] },
  ),
  lengthOf(LANDMARK_GROUP.bridges, {
    id: 'charlesBridge',
    qid: 'Q204871',
    label: 'Charles Bridge',
    name: 'the Charles Bridge in Prague',
  }),
  lengthOf(LANDMARK_GROUP.bridges, {
    id: 'sydneyHarbourBridge',
    qid: 'Q54495',
    label: 'Sydney Harbour Bridge',
    name: 'the Sydney Harbour Bridge',
  }),
  lengthOf(
    LANDMARK_GROUP.bridges,
    {
      id: 'millauViaduct',
      qid: 'Q99236',
      label: 'Millau Viaduct',
      name: 'the Millau Viaduct',
    },
    { notWalkable: true },
  ),
  lengthOf(
    LANDMARK_GROUP.bridges,
    {
      id: 'oresundBridge',
      qid: 'Q297871',
      label: 'Øresund Bridge',
      name: 'the Øresund Bridge',
    },
    { notWalkable: true },
  ),
  lengthOf(
    LANDMARK_GROUP.bridges,
    {
      id: 'akashiBridge',
      qid: 'Q184213',
      label: 'Akashi Kaikyō Bridge',
      name: 'the Akashi Kaikyō Bridge',
    },
    { notWalkable: true },
  ),
  lengthOf(LANDMARK_GROUP.bridges, {
    id: 'manhattanBridge',
    qid: 'Q125050',
    label: 'Manhattan Bridge',
    name: 'the Manhattan Bridge',
  }),
  lengthOf(LANDMARK_GROUP.bridges, {
    id: 'chainBridge',
    qid: 'Q465534',
    label: 'Széchenyi Chain Bridge',
    name: 'the Chain Bridge in Budapest',
  }),
  lengthOf(
    LANDMARK_GROUP.bridges,
    {
      id: 'rioNiteroiBridge',
      qid: 'Q1367127',
      label: 'Rio–Niterói Bridge',
      name: 'the Rio–Niterói Bridge',
    },
    { notWalkable: true },
  ),
  heightOf(LANDMARK_GROUP.buildings, {
    id: 'eiffelTower',
    qid: 'Q243',
    label: 'Eiffel Tower',
    name: 'the Eiffel Tower',
  }),
  heightOf(LANDMARK_GROUP.buildings, {
    id: 'burjKhalifa',
    qid: 'Q12495',
    label: 'Burj Khalifa',
    name: 'the Burj Khalifa',
  }),
  heightOf(LANDMARK_GROUP.buildings, {
    id: 'bigBen',
    qid: 'Q41225',
    label: 'Big Ben',
    name: 'the Big Ben clock tower',
  }),
  heightOf(LANDMARK_GROUP.buildings, {
    id: 'greatPyramid',
    qid: 'Q37200',
    label: 'Great Pyramid of Giza',
    name: 'the Great Pyramid of Giza',
  }),
  heightOf(LANDMARK_GROUP.buildings, {
    id: 'washingtonMonument',
    qid: 'Q178114',
    label: 'Washington Monument',
    name: 'the Washington Monument',
  }),
  heightOf(LANDMARK_GROUP.buildings, {
    id: 'gatewayArch',
    qid: 'Q2027162',
    label: 'Gateway Arch',
    name: 'the Gateway Arch in St. Louis',
  }),
  heightOf(LANDMARK_GROUP.buildings, {
    id: 'spaceNeedle',
    qid: 'Q5317',
    label: 'Space Needle',
    name: 'the Space Needle in Seattle',
  }),
  heightOf(LANDMARK_GROUP.buildings, {
    id: 'shanghaiTower',
    qid: 'Q18547',
    label: 'Shanghai Tower',
    name: 'the Shanghai Tower',
  }),
  heightOf(LANDMARK_GROUP.buildings, {
    id: 'willisTower',
    qid: 'Q29294',
    label: 'Willis Tower',
    name: 'the Willis Tower in Chicago',
  }),
  heightOf(LANDMARK_GROUP.buildings, {
    id: 'cnTower',
    qid: 'Q134883',
    label: 'CN Tower',
    name: 'the CN Tower in Toronto',
  }),
];
