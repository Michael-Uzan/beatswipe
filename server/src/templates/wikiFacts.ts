import {
  LEANS_ON_CONTEXT,
  NOT_SENTENCE_END,
  WIKI_FACT,
  WIKI_HOOKS,
} from '../consts/didYouKnow.consts';

export function sentencesOf(paragraph: string): string[] {
  const pieces = paragraph.split(/(?<=[.!?]["”]?)\s+/).filter(Boolean);
  const sentences: string[] = [];
  for (const piece of pieces) {
    const previous = sentences[sentences.length - 1];
    const continues =
      previous !== undefined && (NOT_SENTENCE_END.test(previous) || /^[a-z0-9]/.test(piece));
    if (continues) {
      sentences[sentences.length - 1] = `${previous} ${piece}`;
    } else {
      sentences.push(piece);
    }
  }

  return sentences;
}

function hookScore(sentence: string): number {
  return WIKI_HOOKS.filter((hook) => hook.test(sentence)).length;
}

// Sentences worth a "did you know": past the opening definition, card-sized, with a hook.
export function wikiFacts(extract: string): string[] {
  const sentences = extract
    .split('\n')
    .flatMap((paragraph) => sentencesOf(paragraph.replace(/\s+/g, ' ').trim()));
  const scored = sentences
    .slice(1)
    .filter((text) => text.length >= WIKI_FACT.minChars && text.length <= WIKI_FACT.maxChars)
    .filter((text) => !LEANS_ON_CONTEXT.test(text))
    .map((text, position) => ({ text, position, score: hookScore(text) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.position - b.position);

  return scored.slice(0, WIKI_FACT.maxFacts).map((item) => item.text);
}
