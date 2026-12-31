import type { LandmarkGroup } from '../../src/types/place.types';
import { PROPERTY } from './placesFetch.consts';
import type { LandmarkSeed } from './places.types';

type Extra = Partial<Pick<LandmarkSeed, 'typed' | 'alsoFound' | 'note' | 'notWalkable'>>;

interface Item {
  id: string;
  qid: string;
  label: string;
  name: string;
}

function seedOf(
  group: LandmarkGroup,
  item: Item,
  dimension: 'length' | 'height',
  extra: Extra,
): LandmarkSeed {
  const { id, qid, label, name } = item;
  const wikidata = { qid, label, property: PROPERTY[dimension] };

  return { id, group, name, wikidata, ...extra };
}

export function lengthOf(group: LandmarkGroup, item: Item, extra: Extra = {}): LandmarkSeed {
  return seedOf(group, item, 'length', extra);
}

export function heightOf(group: LandmarkGroup, item: Item, extra: Extra = {}): LandmarkSeed {
  return seedOf(group, item, 'height', extra);
}
