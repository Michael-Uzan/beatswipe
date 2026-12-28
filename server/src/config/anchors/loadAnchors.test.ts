import { describe, expect, it } from 'vitest';

import { ANCHOR_WORLD } from '@beatswipe/shared';

import { ANCHOR_KIND, ANCHOR_STATUS } from '../../consts/anchor.consts';
import { anchorSchema } from '../../schemas/anchor.schemas';
import { loadAnchors, parseWorldFile } from './loadAnchors';

const VALID = {
  id: 'testRound',
  world: ANCHOR_WORLD.screenSport,
  kind: ANCHOR_KIND.duration,
  status: ANCHOR_STATUS.draft,
  value: 180,
  range: null,
  unit: 'seconds',
  subject: 'a test round',
  fact: 'A test round lasts 3 minutes.',
  didYouKnow: 'A test song was written about it.',
  sources: [{ url: 'https://example.org/round', checkedAt: '2026-12-27' }],
};

describe('anchor library', () => {
  it('every anchor has a source, a did-you-know and exactly one of value or range', () => {
    expect(anchorSchema.safeParse(VALID).success).toBe(true);
    expect(anchorSchema.safeParse({ ...VALID, sources: [] }).success).toBe(false);
    expect(anchorSchema.safeParse({ ...VALID, didYouKnow: '' }).success).toBe(false);
    expect(anchorSchema.safeParse({ ...VALID, range: { min: 1, max: 2 } }).success).toBe(false);
    expect(anchorSchema.safeParse({ ...VALID, value: null }).success).toBe(false);
    expect(() => loadAnchors({ approvedOnly: false })).not.toThrow();
  });

  it('a library did-you-know must name its subject', () => {
    const dangling = { ...VALID, didYouKnow: 'Those 88 keys run from A0 up to C8.' };

    expect(anchorSchema.safeParse(dangling).success).toBe(false);
    expect(
      anchorSchema.safeParse({ ...VALID, didYouKnow: "A piano's 88 keys run from A0." }).success,
    ).toBe(true);
    expect(() => loadAnchors({ approvedOnly: false })).not.toThrow();
  });

  it('a fact anchor has no value or range but a fixed truth', () => {
    const fact = { ...VALID, kind: ANCHOR_KIND.fact, value: null, truth: true };

    expect(anchorSchema.safeParse(fact).success).toBe(true);
    expect(anchorSchema.safeParse({ ...fact, truth: undefined }).success).toBe(false);
    expect(anchorSchema.safeParse({ ...fact, value: 3 }).success).toBe(false);
  });

  it('an anchor filed under the wrong world file is rejected', () => {
    expect(() => parseWorldFile(ANCHOR_WORLD.theory, [VALID])).toThrow(/testRound/);
    expect(parseWorldFile(ANCHOR_WORLD.screenSport, [VALID])).toHaveLength(1);
  });

  it('anchor ids are unique across worlds', () => {
    const ids = loadAnchors({ approvedOnly: false }).map((anchor) => anchor.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('draft anchors are not loaded for cards', () => {
    const all = loadAnchors({ approvedOnly: false });
    const forCards = loadAnchors();

    expect(forCards.every((anchor) => anchor.status === ANCHOR_STATUS.approved)).toBe(true);
    expect(forCards).toHaveLength(
      all.filter((anchor) => anchor.status === ANCHOR_STATUS.approved).length,
    );
  });
});
