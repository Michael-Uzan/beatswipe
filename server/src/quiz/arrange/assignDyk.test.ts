import { describe, expect, it } from 'vitest';

import { DYK_KIND, DYK_TIER } from '../../consts/arrange.consts';
import type { DykCandidate } from '../../types/arrange.types';
import { quizTrack } from '../../templates/checks/checks.fixtures';
import { createRng } from '../../utils/random.utils';
import { makeCandidate } from './arrange.utils';
import { fillerItem } from './arrange.fixtures';
import { assignSlots } from './assignDyk';

const ITEMS = [1, 2, 3].map((number) => fillerItem(`c${number}`, quizTrack(number)));

function candidate(text: string, kindKey?: string): DykCandidate {
  return makeCandidate(DYK_TIER.playlistLink, text, [], { kindKey });
}

function assign(candidates: DykCandidate[][]): (string | undefined)[] {
  return assignSlots(ITEMS, candidates, null, createRng('assign')).map((slot) => slot?.text);
}

describe('assignSlots kinds', () => {
  it('a quiz shows at most one link of each relation', () => {
    const albumA = candidate('album A', DYK_KIND.linkAlbum);
    const albumB = candidate('album B', DYK_KIND.linkAlbum);
    const year = candidate('year', DYK_KIND.linkYear);
    const texts = assign([[albumA], [albumB], [year]]);

    expect(texts.filter((text) => text?.startsWith('album'))).toEqual(['album A']);
    expect(texts[2]).toBe('year');
  });

  it('a quiz shows at most one sound line', () => {
    const first = candidate('sound one', DYK_KIND.mathsSound);
    const second = candidate('sound two', DYK_KIND.mathsSound);
    const walk = candidate('walk', DYK_KIND.mathsWalk);
    const texts = assign([[first], [second], [walk]]);

    expect(texts.filter((text) => text?.startsWith('sound'))).toEqual(['sound one']);
    expect(texts[2]).toBe('walk');
  });

  it('a card that loses its link falls through to its next candidate', () => {
    const link = candidate('album A', DYK_KIND.linkAlbum);
    const again = candidate('album B', DYK_KIND.linkAlbum);
    const plain = candidate('plain fact');
    const texts = assign([[link], [again, plain], []]);

    expect(texts[1]).toBe('plain fact');
  });
});
