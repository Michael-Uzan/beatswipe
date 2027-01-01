import type { Impact } from '@beatswipe/shared';

import { GUESS } from '../config/guess.config';
import { LEANS_ON_CONTEXT } from '../consts/didYouKnow.consts';
import {
  GUESS_TEXT,
  IMPACT_PATTERNS,
  IMPACT_SKIP_PATTERN,
  VIEW_UNIT,
} from '../consts/guess.consts';
import { fillSlots } from '../templates/render/fillSlots';
import { sentencesOf } from '../templates/wikiFacts';
import type { ImpactInput } from '../types/guess.types';
import { collapseWhitespace } from '../utils/text.utils';

function isUsable(sentence: string): boolean {
  const fits = sentence.length <= GUESS.impactMaxChars;

  return fits && !IMPACT_SKIP_PATTERN.test(sentence) && !LEANS_ON_CONTEXT.test(sentence);
}

function wikiImpact(wiki: ImpactInput['wiki']): Impact | null {
  if (wiki === null) {
    return null;
  }
  const sentences = wiki.extract
    .split('\n')
    .flatMap((paragraph) => sentencesOf(collapseWhitespace(paragraph)));
  // The first sentence is the article's definition of the song.
  const usable = sentences.slice(1).filter(isUsable);
  for (const pattern of IMPACT_PATTERNS) {
    const text = usable.find((sentence) => pattern.test(sentence));
    if (text !== undefined) {
      return { text, sourceUrl: wiki.url };
    }
  }

  return null;
}

// Rounded down: never more views than the video has.
function viewAmount(views: number): string {
  if (views >= VIEW_UNIT.billion) {
    const tenths = Math.floor(views / (VIEW_UNIT.billion / 10));

    return fillSlots(GUESS_TEXT.billion, { count: String(tenths / 10) });
  }

  return fillSlots(GUESS_TEXT.million, { count: String(Math.floor(views / VIEW_UNIT.million)) });
}

function countImpact(coverCount: number | null, viewCount: number | null): Impact | null {
  if (coverCount !== null && coverCount >= GUESS.minCovers) {
    const text = fillSlots(GUESS_TEXT.covers, { count: String(coverCount) });

    return { text, sourceUrl: null };
  }
  if (viewCount !== null && viewCount >= GUESS.minViews) {
    const text = fillSlots(GUESS_TEXT.views, { amount: viewAmount(viewCount) });

    return { text, sourceUrl: null };
  }

  return null;
}

export function impactOf({ wiki, coverCount, viewCount }: ImpactInput): Impact | null {
  return wikiImpact(wiki) ?? countImpact(coverCount, viewCount);
}
