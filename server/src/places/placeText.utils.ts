import type { City } from '../types/place.types';

export function withCountry(text: string, country?: string): string {
  return country ? `${text} (${country})` : text;
}

function cityLabel(city: City): string {
  return city.name === city.country ? city.name : withCountry(city.name, city.country);
}

// A country both cities share is said once, after the second.
export function tripNames(from: City, to: City): { fromName: string; toName: string } {
  const fromName = from.country === to.country ? from.name : cityLabel(from);
  const toName = cityLabel(to);

  return { fromName, toName };
}
