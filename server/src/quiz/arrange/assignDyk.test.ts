import { describe, expect, it } from 'vitest';

import { DISTANCE_KIND, DYK_KIND, DYK_TIER } from '../../consts/arrange.consts';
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

  it('a card that loses its link falls through to its next candidate', () => {
    const link = candidate('album A', DYK_KIND.linkAlbum);
    const again = candidate('album B', DYK_KIND.linkAlbum);
    const plain = candidate('plain fact');
    const texts = assign([[link], [again, plain], []]);

    expect(texts[1]).toBe('plain fact');
  });
});

describe('assignSlots places', () => {
  function placed(text: string, placeIds: string[]): DykCandidate {
    return makeCandidate(DYK_TIER.maths, text, [], { placeIds });
  }

  it('the same place is never named on two cards', () => {
    const drive = placed('paris to brussels', ['paris', 'brussels']);
    const sound = placed('london to paris', ['london', 'paris']);
    const lap = placed('running track', ['runningTrack']);
    const texts = assign([[drive], [sound, lap], []]);

    expect(texts.slice(0, 2)).toEqual(['paris to brussels', 'running track']);
  });
});

describe('assignSlots distance facts', () => {
  function distance(text: string, kindKey: string): DykCandidate {
    return candidate(text, kindKey);
  }

  it('never shows more than 2 distance facts, whatever their sorts', () => {
    const texts = assign([
      [distance('trip', DISTANCE_KIND.cardTrip)],
      [distance('scream', DISTANCE_KIND.tower)],
      [distance('moon', DISTANCE_KIND.space), candidate('plain')],
    ]);

    expect(texts).toEqual(['trip', 'scream', 'plain']);
  });

  it('never shows two of one sort', () => {
    const texts = assign([
      [distance('one tower', DISTANCE_KIND.tower)],
      [distance('other tower', DISTANCE_KIND.tower), distance('stadium', DISTANCE_KIND.stadium)],
      [],
    ]);

    expect(texts.slice(0, 2)).toEqual(['one tower', 'stadium']);
  });
});
