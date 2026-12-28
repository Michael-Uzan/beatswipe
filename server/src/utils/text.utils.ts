export function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

// NFKC turns styled letters (𝙃𝙀𝘼𝙑𝙀𝙉𝙇𝙔, fullwidth) into plain ones; accents stay.
export function toPlainText(text: string): string {
  return collapseWhitespace(text.normalize('NFKC'));
}

// '"Heroes"' → 'Heroes': a title that already carries its own quotes.
export function unquoted(text: string): string {
  return text
    .trim()
    .replace(/^["“”]+([^"“”]*)["“”]+$/u, '$1')
    .trim();
}

export function normalizeForCompare(text: string): string {
  const withoutAccents = text.normalize('NFKD').replace(/\p{M}/gu, '');
  const withoutApostrophes = withoutAccents.toLowerCase().replace(/['’‘`]/g, '');
  const lettersAndDigits = withoutApostrophes.replace(/[^\p{L}\p{N}]+/gu, ' ');

  return collapseWhitespace(lettersAndDigits);
}

// "Hurt - Remastered" and "Hurt (Remastered 2011)" are both "hurt".
export function baseTitle(title: string): string {
  const withoutBrackets = title.replace(/[([][^)\]]*[)\]]/g, ' ');

  return normalizeForCompare(withoutBrackets.split(' - ')[0] ?? '');
}
