import { isDeepStrictEqual } from 'node:util';

import type { PlaceStatus } from '../../src/types/place.types';

// The reviewer's status survives a re-run only while the rest of the row is the same.
export function keepApproval<Row extends { status: PlaceStatus }>(
  fresh: Row[],
  previous: Row[],
  idOf: (row: Row) => string,
): Row[] {
  const known = new Map(previous.map((row) => [idOf(row), row]));

  return fresh.map((row) => {
    const old = known.get(idOf(row));
    const unchanged = old && isDeepStrictEqual({ ...old, status: row.status }, row);

    return unchanged ? old : row;
  });
}
