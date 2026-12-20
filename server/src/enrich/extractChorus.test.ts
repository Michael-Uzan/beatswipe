import { describe, expect, it } from 'vitest';

import { INVENTED_LYRICS } from '../sources/lrclib/lrclib.fixtures';
import { extractChorus, toChorusQuote } from './extractChorus';

describe('extractChorus', () => {
  it('picks the stanza that repeats most', () => {
    expect(extractChorus(INVENTED_LYRICS)?.split('\n')[0]).toBe(
      'Hold on, the night is turning over',
    );
  });

  it('ignores case and punctuation when comparing stanzas', () => {
    const lyrics = [
      'Run away now',
      'Far from here',
      '',
      'Verse line',
      'Another',
      '',
      'run away, NOW!',
      'far from here',
    ].join('\n');

    expect(extractChorus(lyrics)).toBe('Run away now\nFar from here');
  });

  it('finds a repeated line run when stanzas differ', () => {
    const lyrics = [
      'Morning comes too slow',
      'Sing it loud',
      'Sing it proud',
      '',
      'Evening falls too fast',
      'Sing it loud',
      'Sing it proud',
      'Then we go',
    ].join('\n');

    expect(extractChorus(lyrics)).toBe('Sing it loud\nSing it proud');
  });

  it('null when nothing repeats', () => {
    expect(extractChorus('One line\nTwo line\n\nThree line\nFour line')).toBeNull();
  });
});

describe('toChorusQuote', () => {
  it('cuts at 25 words and joins lines with a slash', () => {
    const chorus = Array.from({ length: 8 }, (_, i) => `word${i} a b c`).join('\n');
    const quote = toChorusQuote(chorus) ?? '';

    expect(quote.split(' ').filter((word) => word !== '/')).toHaveLength(25);
    expect(quote.startsWith('word0 a b c / word1')).toBe(true);
  });

  it('null stays null', () => {
    expect(toChorusQuote(null)).toBeNull();
  });
});
