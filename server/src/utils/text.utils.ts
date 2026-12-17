export function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

// NFKC turns styled letters (𝙃𝙀𝘼𝙑𝙀𝙉𝙇𝙔, fullwidth) into plain ones; accents stay.
export function toPlainText(text: string): string {
  return collapseWhitespace(text.normalize('NFKC'));
}

export function normalizeForCompare(text: string): string {
  const withoutAccents = text.normalize('NFKD').replace(/\p{M}/gu, '');
  const withoutApostrophes = withoutAccents.toLowerCase().replace(/['’‘`]/g, '');
  const lettersAndDigits = withoutApostrophes.replace(/[^\p{L}\p{N}]+/gu, ' ');

  return collapseWhitespace(lettersAndDigits);
}
