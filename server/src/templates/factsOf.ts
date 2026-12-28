import { CHECK_FACTS } from '../consts/cardFacts.consts';
import type { CardFact, Finding } from '../types/templates.types';

// Every song fact a card shows: its tracks crossed with what the check reveals.
export function factsOf(finding: Finding): CardFact[] {
  const keys = new Set([...CHECK_FACTS[finding.checkId], ...finding.usedFacts]);

  return finding.trackNumbers.flatMap((trackNumber) =>
    [...keys].map((key): CardFact => ({ trackNumber, key })),
  );
}

export function sameFact(a: CardFact, b: CardFact): boolean {
  return a.trackNumber === b.trackNumber && a.key === b.key;
}
