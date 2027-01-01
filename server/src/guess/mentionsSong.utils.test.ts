import { describe, expect, it } from 'vitest';

import { mentionsSong } from './mentionsSong.utils';

describe('mentionsSong', () => {
  it('does not miss a quoted title, straight or curly', () => {
    expect(mentionsSong('Her song "Angel" charted', 'Angel')).toBe(true);
    expect(mentionsSong('Her song “angel” charted', 'Angel')).toBe(true);
  });

  it('does not miss a quoted title with a comma inside the quotes', () => {
    expect(mentionsSong('After “Angel,” they toured', 'Angel')).toBe(true);
  });

  it('does not take an ordinary word for a one word title', () => {
    expect(mentionsSong('an angel sings', 'Angel')).toBe(false);
  });

  it('does not miss a longer title written without quotes', () => {
    expect(mentionsSong('played In the End live', 'In the End')).toBe(true);
    expect(mentionsSong('played in the end live', 'In the End')).toBe(true);
  });

  it('does not match inside a longer word', () => {
    expect(mentionsSong('in the ending', 'In the End')).toBe(false);
  });
});
