import type { StoredCard } from '../types/templates.types';

// Ids follow the final order, so they are assigned after arranging.
export function numberCards(cards: StoredCard[]): StoredCard[] {
  return cards.map((stored, index) => ({
    ...stored,
    card: { ...stored.card, id: `c${index + 1}` },
  }));
}
