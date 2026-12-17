import {
  BRACKET_GROUP_PATTERN,
  DASH_SUFFIX_PATTERN,
  FEATURING_PATTERN,
  HASHTAG_PATTERN,
  KEPT_VERSION_PATTERN,
  NOISE_KEYWORD_PATTERN,
  PIPE_SEPARATOR,
  SYMBOL_PATTERN,
  WITH_CREDIT_PATTERN,
} from '../consts/titleNoise.consts';
import { collapseWhitespace, toPlainText } from '../utils/text.utils';

function dropNoiseBrackets(title: string): string {
  return title.replace(BRACKET_GROUP_PATTERN, (group) => {
    const hasNoiseWord = NOISE_KEYWORD_PATTERN.test(group) && !KEPT_VERSION_PATTERN.test(group);
    const isNoise = hasNoiseWord || WITH_CREDIT_PATTERN.test(group);

    return isNoise ? ' ' : group;
  });
}

// The first segment always stays: it holds the title even when it contains a word like "Live".
function dropNoisePipeSegments(title: string): string {
  const segments = title.split(PIPE_SEPARATOR);
  const kept = segments.filter((segment, i) => i === 0 || !NOISE_KEYWORD_PATTERN.test(segment));

  return kept.join(PIPE_SEPARATOR);
}

export function stripTitleNoise(title: string): string {
  const withoutSymbols = toPlainText(title.replace(SYMBOL_PATTERN, ' '));
  const withoutBrackets = collapseWhitespace(dropNoiseBrackets(withoutSymbols));
  const withoutTails = dropNoisePipeSegments(withoutBrackets)
    .replace(HASHTAG_PATTERN, ' ')
    .replace(DASH_SUFFIX_PATTERN, '');

  return collapseWhitespace(withoutTails);
}

// Runs per side after the split: on the whole title it would eat "ft. X - Song".
export function stripFeaturing(text: string): string {
  return collapseWhitespace(text.replace(FEATURING_PATTERN, ''));
}
