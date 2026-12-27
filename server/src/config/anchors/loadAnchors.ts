import { readFileSync } from 'node:fs';

import { ANCHOR_WORLD } from '@beatswipe/shared';
import type { AnchorWorld } from '@beatswipe/shared';

import { ANCHOR_STATUS } from '../../consts/anchor.consts';
import { anchorSchema } from '../../schemas/anchor.schemas';
import type { Anchor } from '../../types/anchor.types';

export function parseWorldFile(world: AnchorWorld, raw: unknown): Anchor[] {
  const anchors = anchorSchema.array().parse(raw);
  const misfiled = anchors.filter((anchor) => anchor.world !== world).map((anchor) => anchor.id);
  if (misfiled.length > 0) {
    throw new Error(`anchors in ${world}.json belong to another world: ${misfiled.join(', ')}`);
  }

  return anchors;
}

function readWorld(world: AnchorWorld): Anchor[] {
  const file = new URL(`./${world}.json`, import.meta.url);

  return parseWorldFile(world, JSON.parse(readFileSync(file, 'utf8')));
}

// Only approved anchors reach cards; drafts wait for Michael's review.
export function loadAnchors(options = { approvedOnly: true }): Anchor[] {
  const all = Object.values(ANCHOR_WORLD).flatMap(readWorld);

  return options.approvedOnly
    ? all.filter((anchor) => anchor.status === ANCHOR_STATUS.approved)
    : all;
}
