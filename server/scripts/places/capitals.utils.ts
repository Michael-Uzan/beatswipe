import { COUNTRY_SHORT_NAMES } from './country.consts';
import type { CapitalRow } from './placesFetch.schemas';

export function currentCapitals(rows: CapitalRow[], excluded: readonly string[]) {
  const preferred = new Set(
    rows.filter((row) => row.rank === 'PreferredRank').map((row) => row.country),
  );
  const kept = rows.filter((row) => row.rank === 'PreferredRank' || !preferred.has(row.country));
  const byCity = new Map(kept.map((row) => [row.city, row]));

  return [...byCity.values()]
    .filter((row) => !excluded.includes(row.city))
    .map((row) => {
      const { city: qid, countryLabel, label, lat, lon } = row;
      const country = COUNTRY_SHORT_NAMES[countryLabel] ?? countryLabel;

      return { qid, label, country, lat, lon };
    });
}
