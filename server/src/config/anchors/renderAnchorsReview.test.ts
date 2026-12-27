import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { ANCHOR_WORLD } from '@beatswipe/shared';

import { ANCHOR_KIND, ANCHOR_STATUS } from '../../consts/anchor.consts';
import type { Anchor } from '../../types/anchor.types';
import { loadAnchors } from './loadAnchors';
import { renderAnchorsReview } from './renderAnchorsReview';

const REVIEW_PAGE = new URL('../../../../docs/anchors.md', import.meta.url);

const RANGE_ANCHOR: Anchor = {
  id: 'testRange',
  world: ANCHOR_WORLD.science,
  kind: ANCHOR_KIND.rate,
  status: ANCHOR_STATUS.draft,
  value: null,
  range: { min: 100, max: 120 },
  unit: 'per minute',
  subject: 'a | piped subject',
  fact: 'Facts with a | pipe stay in one cell.',
  didYouKnow: 'A music fact.',
  sources: [{ url: 'https://example.org/a', checkedAt: '2026-12-27' }],
};

describe('renderAnchorsReview', () => {
  it('docs/anchors.md matches the JSON', () => {
    const expected = renderAnchorsReview(loadAnchors({ approvedOnly: false }));

    expect(readFileSync(REVIEW_PAGE, 'utf8')).toBe(expected);
  });

  it('shows ranges and escapes pipes so the table never breaks', () => {
    const page = renderAnchorsReview([RANGE_ANCHOR]);

    expect(page).toContain('## science');
    expect(page).toContain('100–120 per minute');
    expect(page).toContain('Facts with a \\| pipe stay in one cell.');
    expect(page).toContain('[1](https://example.org/a)');
  });
});
