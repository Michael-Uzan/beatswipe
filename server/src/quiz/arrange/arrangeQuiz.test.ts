import { REVEAL_NOTE, TOPIC } from '@beatswipe/shared';
import { describe, expect, it } from 'vitest';

import { CHECK_ID } from '../../consts/templates.consts';
import type { ArrangeItem } from '../../types/arrange.types';
import { quizTrack } from '../../templates/checks/checks.fixtures';
import { createRng } from '../../utils/random.utils';
import { ARRANGE_WORDING } from './arrange.wording.consts';
import { aiItemOf, arrangeContext, fillerItem, itemOf, keyPayoffItem } from './arrange.fixtures';
import { arrangeQuiz } from './arrangeQuiz';
import { findingOf, singleOf } from './clues.fixtures';

const MINOR = { tonic: 'A', mode: 'minor' } as const;

function arrange(items: ArrangeItem[], tracks = [quizTrack(1)], seed = 'arrange') {
  return arrangeQuiz(items, arrangeContext({ tracks, rng: createRng(seed) }));
}

function textsOf(items: ReturnType<typeof arrange>): (string | null)[] {
  return items.map((stored) => stored.reveal.didYouKnow?.text ?? null);
}

function kindsOf(items: ReturnType<typeof arrange>): (string | null)[] {
  return items.map((stored) => stored.reveal.didYouKnow?.kind ?? null);
}

function keyQuiz(extra: Partial<Parameters<typeof quizTrack>[1]> = {}) {
  const tracks = Array.from({ length: 8 }, (_, index) =>
    index === 7
      ? quizTrack(8, { title: 'Fear of the Dark', key: MINOR })
      : quizTrack(index + 1, extra),
  );
  const fillers = tracks.slice(0, 7).map((track) => fillerItem(`t${track.number}`, track));

  return { tracks, items: [...fillers, keyPayoffItem('pay', tracks[7] ?? quizTrack(8))] };
}

describe('arrangeQuiz', () => {
  it('a 3-card quiz gets no clue and does not crash', () => {
    const tracks = [1, 2, 3].map((num) => quizTrack(num, { key: MINOR }));
    const items = [
      keyPayoffItem('a', tracks[0] ?? quizTrack(1)),
      ...tracks.slice(1).map((song) => fillerItem(`t${song.number}`, song)),
    ];
    const out = arrange(items, tracks);

    expect(out).toHaveLength(3);
    expect(kindsOf(out)).not.toContain(REVEAL_NOTE.hint);
  });

  it('the payoff is last and the clue sits on card 3, 4 or 5', () => {
    const { tracks, items } = keyQuiz();
    const out = arrange(items, tracks);
    const clueAt = kindsOf(out).indexOf(REVEAL_NOTE.hint);

    expect(out.at(-1)?.card.id).toBe('pay');
    expect([2, 3, 4]).toContain(clueAt);
    expect(kindsOf(out).filter((kind) => kind === REVEAL_NOTE.hint)).toHaveLength(1);
  });

  it('the clue never replaces an anchor or wikipedia fact', () => {
    const wiki = { url: 'https://w.example', facts: ['It was written in one night.'] };
    const { tracks, items } = keyQuiz({ wiki });
    const out = arrange(items, tracks);

    expect(kindsOf(out)).not.toContain(REVEAL_NOTE.hint);
    expect(textsOf(out)[2]).toContain('written in one night');
  });

  it('a year fact never appears as did-you-know while a year card about that song is in the quiz', () => {
    const tracks = [quizTrack(1, { year: 1990 }), quizTrack(2, { year: 1990 }), quizTrack(3)];
    const yearCard = itemOf(
      'y',
      findingOf(CHECK_ID.oldest, [tracks[1] ?? quizTrack(2)], singleOf(['a', 'b', 'c', 'd'], 'a')),
    );
    const out = arrange([fillerItem('s', tracks[0] ?? quizTrack(1)), yearCard], tracks);

    expect(textsOf(out)[0] ?? '').not.toContain(tracks[1]?.label);
  });

  it('a teaser only names a topic that comes later', () => {
    const topics = [TOPIC.lyrics, TOPIC.releaseHistory, TOPIC.songStats];
    const items = topics.map((topic, index) => aiItemOf(`a${index}`, topic));
    const quiz = arrange(items);
    const out = textsOf(quiz);
    const teasers = ARRANGE_WORDING.teasers;

    expect(teasers[TOPIC.releaseHistory] as readonly string[]).toContain(out[0]);
    expect(teasers[TOPIC.songStats] as readonly string[]).toContain(out[1]);
    expect(out[2]).toBeNull();
    expect(kindsOf(quiz)).toEqual([REVEAL_NOTE.teaser, REVEAL_NOTE.teaser, null]);
  });

  it('the same album link shows once, whatever the phrasing or pair', () => {
    const tracks = [1, 2, 3, 4].map((num) =>
      quizTrack(num, { album: num <= 2 ? 'Storm' : `Other ${num}`, durationSec: 0 }),
    );
    const items = tracks.map((track) => fillerItem(`t${track.number}`, track));
    const shown = textsOf(arrange(items, tracks)).filter((text) => text?.includes('Storm'));

    expect(shown).toHaveLength(1);
  });

  it('a did-you-know never repeats its own card fact', () => {
    const tracks = [1, 2, 3, 4].map((num) =>
      quizTrack(num, { album: num <= 2 ? 'Storm' : `Other ${num}`, year: 1990 + num }),
    );
    const albumCard = itemOf(
      'album',
      findingOf(
        CHECK_ID.sameAlbum,
        [tracks[0] ?? quizTrack(1), tracks[1] ?? quizTrack(2)],
        singleOf(['a', 'b', 'c', 'd'], 'a'),
      ),
    );
    const rest = tracks.slice(2).map((track) => fillerItem(`t${track.number}`, track));
    const out = textsOf(arrange([albumCard, ...rest], tracks));

    expect(out[0] ?? '').not.toContain('Storm');
  });

  it('no did-you-know text repeats in a quiz', () => {
    const track = quizTrack(1);
    const items = [fillerItem('a', track), fillerItem('b', track), fillerItem('c', track)];
    const texts = textsOf(arrange(items, [track])).filter((text) => text !== null);

    expect(new Set(texts).size).toBe(texts.length);
  });

  it('an AI item (finding null) is kept and never becomes the payoff', () => {
    const { tracks, items } = keyQuiz();
    const ai = aiItemOf('ai', TOPIC.stories);
    const out = arrange([ai, ...items], tracks);

    expect(out[0]?.card.id).toBe('ai');
    expect(out.at(-1)?.card.id).toBe('pay');
  });

  it('no hint brings its own "Remember", since the page labels it', () => {
    const clues = Object.entries(ARRANGE_WORDING).flatMap(([name, phrasings]) =>
      name.startsWith('clue') ? (phrasings as readonly string[]) : [],
    );

    expect(clues.length).toBeGreaterThan(0);
    expect(clues.filter((clue) => /^(remember|hold on)/i.test(clue))).toEqual([]);
  });

  it('same seed gives the same arrangement', () => {
    const { tracks, items } = keyQuiz();

    expect(arrange(items, tracks)).toEqual(arrange(items, tracks));
  });
});
