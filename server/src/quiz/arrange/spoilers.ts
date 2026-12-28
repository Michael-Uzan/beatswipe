import type { ArrangeItem } from '../../types/arrange.types';
import type { CardFact } from '../../types/templates.types';
import { sameFact } from '../../templates/factsOf';

// True when the touched facts are shown by any card outside `skip`.
export function spoilsOthers(touches: CardFact[], items: ArrangeItem[], skip: number[]): boolean {
  return items.some(
    (item, index) =>
      !skip.includes(index) &&
      item.facts.some((fact) => touches.some((touched) => sameFact(fact, touched))),
  );
}
