import { describe, expect, it } from 'vitest';

import { CARD_FORMAT, CARD_ORIGIN, quizCardSchema, revealSchema } from '@beatswipe/shared';

import { createRng } from '../../utils/random.utils';
import { SONG_CHECKS } from '../checks/allChecks';
import { contextOf } from '../checks/checks.fixtures';
import { ANCHOR_CHECKS } from '../anchors/anchorChecks';
import { fingerprintOf } from '../fingerprint';
import { decadeSong } from '../checks/releaseOrderChecks';
import { RENDER_ANCHORS, RICH_TRACKS } from './render.fixtures';
import { renderCard, renderCards } from './renderCard';

function renderCtx(seed = 'render') {
  return { tracks: RICH_TRACKS, rng: createRng(seed), anchors: RENDER_ANCHORS };
}

function firstOf<T>(items: T[]): T {
  const [item] = items;
  if (item === undefined) {
    throw new Error('fixture produced nothing');
  }

  return item;
}

describe('renderCard', () => {
  const findings = [...SONG_CHECKS, ...ANCHOR_CHECKS].flatMap((check) =>
    check({ ...contextOf(RICH_TRACKS), anchors: RENDER_ANCHORS }),
  );

  it('every finding becomes a valid card and reveal with no slot left unfilled', () => {
    for (const finding of findings) {
      const stored = renderCard(finding, 'card-1', renderCtx());
      const reveal = { ...stored.reveal, correct: true };

      expect(quizCardSchema.safeParse(stored.card).success, finding.checkId).toBe(true);
      expect(revealSchema.safeParse(reveal).success, finding.checkId).toBe(true);
      expect(stored.card.text).not.toMatch(/\{[\w.^]+\}/);
      expect(stored.reveal.explanation).not.toMatch(/\{[\w.^]+\}/);
    }
  });

  it('the card a player sees never carries the answer', () => {
    const stored = renderCard(firstOf(findings), 'card-1', renderCtx());

    expect(Object.keys(stored.card).sort()).toEqual(
      ['anchorWorld', 'format', 'id', 'options', 'origin', 'text', 'topics', 'trackNumbers'].sort(),
    );
    expect(stored.card.origin).toBe(CARD_ORIGIN.template);
  });

  it('a false decade swipe explains with the real year, not the claimed decade', () => {
    const falseClaim = firstOf(
      decadeSong(contextOf(RICH_TRACKS)).filter(
        (finding) =>
          finding.answer.format === CARD_FORMAT.swipe &&
          !finding.answer.truth &&
          finding.trackNumbers[0] === 5,
      ),
    );
    const stored = renderCard(falseClaim, 'card-1', renderCtx());

    expect(stored.reveal.correctAnswer).toBe(false);
    expect(stored.reveal.explanation).toContain('1994');
  });

  it('single and multi reveals name the correct option ids', () => {
    for (const finding of findings) {
      const stored = renderCard(finding, 'card-1', renderCtx());
      const { answer } = finding;
      if (answer.format === CARD_FORMAT.single) {
        expect(stored.reveal.correctOptionIds).toEqual([answer.correctId]);
        expect(stored.reveal.correctAnswer).toBe(answer.correctId);
      }
      if (answer.format === CARD_FORMAT.multi) {
        expect(stored.reveal.correctOptionIds).toEqual(answer.correctIds);
      }
      if (answer.format === CARD_FORMAT.swipe) {
        expect(stored.reveal.correctOptionIds).toBeNull();
      }
    }
  });

  it('same seed gives the same wording; fingerprint ignores wording', () => {
    const finding = firstOf(findings.slice(3));
    const first = renderCard(finding, 'card-1', renderCtx('same'));
    const again = renderCard(finding, 'card-1', renderCtx('same'));

    expect(again).toEqual(first);
    expect(first.fingerprint).toBe(fingerprintOf(finding));
  });

  it('a quiz never shows the same did-you-know twice', () => {
    const items = findings.slice(0, 10).map((finding, index) => ({ finding, id: `c${index}` }));
    const facts = renderCards(items, renderCtx()).map((stored) => stored.reveal.didYouKnow.text);

    expect(new Set(facts).size).toBe(facts.length);
  });
});
