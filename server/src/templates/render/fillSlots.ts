const SLOT_PATTERN = /\{([\w.^]+)\}/g;

// One pass, so braces inside slot values (lyrics) are never read as slots.
export function fillSlots(template: string, slots: Record<string, string>): string {
  return template.replace(SLOT_PATTERN, (_match, name: string) => {
    const value = slots[name];
    if (value === undefined) {
      throw new Error(`unfilled slot {${name}}`);
    }

    return value;
  });
}
