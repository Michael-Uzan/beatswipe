import { z } from 'zod';

import { ANCHOR_WORLD } from '@beatswipe/shared';

import { ANCHOR_KIND, ANCHOR_STATUS } from '../consts/anchor.consts';
import { NO_SUBJECT_START } from '../consts/didYouKnow.consts';

const sourceSchema = z.object({
  url: z.url(),
  checkedAt: z.iso.date(),
});

// Fact anchors carry a fixed truth; every other kind has exactly one of value / range.
export const anchorSchema = z
  .object({
    id: z.string().trim().min(1),
    world: z.enum(Object.values(ANCHOR_WORLD)),
    kind: z.enum(Object.values(ANCHOR_KIND)),
    status: z.enum(Object.values(ANCHOR_STATUS)),
    value: z.number().nullable(),
    range: z.object({ min: z.number(), max: z.number() }).nullable(),
    truth: z.boolean().optional(),
    artist: z.string().trim().min(1).optional(),
    unit: z.string(),
    subject: z.string().trim().min(1),
    fact: z.string().trim().min(1),
    didYouKnow: z
      .string()
      .trim()
      .min(1)
      .refine((text) => !NO_SUBJECT_START.test(text), {
        error: 'did-you-know must name its subject',
      }),
    sources: z.array(sourceSchema).min(1),
  })
  .refine(
    (anchor) => {
      const hasValue = anchor.value !== null;
      const hasRange = anchor.range !== null;
      if (anchor.kind === ANCHOR_KIND.fact) {
        return !hasValue && !hasRange && anchor.truth !== undefined;
      }

      return hasValue !== hasRange && anchor.truth === undefined;
    },
    { error: 'fact anchors need truth only; others need exactly one of value or range' },
  );
