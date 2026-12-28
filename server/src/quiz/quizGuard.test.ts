import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { TEMPLATES } from '../config/templates.config';
import { ANCHOR_KIND } from '../consts/anchor.consts';
import { DYK_TIER } from '../consts/arrange.consts';
import { CHECK_ID, FACT_KEY } from '../consts/templates.consts';
import { sameFact } from '../templates/factsOf';
import type { CheckId } from '../types/templates.types';
import { baseTitle } from '../utils/text.utils';
import { UNDATED_NUMBERS, GUARD_ARTIST, GUARD_TRACKS } from './guard.fixtures';
import {
  CARDS,
  CLUE_SEEDS,
  LINK_FLOOR,
  LINK_SHARE,
  MIN_CLUE_RATE,
  SEEDS,
  anchorInRange,
  anchorOf,
  commonLink,
  comparedMeasures,
  comparedUnit,
  quizOf,
  report,
  sharesFact,
  violation,
  withinRatio,
} from './quizGuard.helpers';

const CLOSE_GAPS: Partial<Record<CheckId, { falseFrom: number; falseUpTo: number }>> = {
  [CHECK_ID.parent]: TEMPLATES.release.parentGap,
  [CHECK_ID.siblings]: TEMPLATES.release.siblingsGap,
};

describe('quiz guard: one-artist playlist', () => {
  it('anchor in range: an anchor card compares with numbers the playlist really has', () => {
    const found = CARDS.flatMap(({ seed, item }) => {
      const anchor = anchorOf(item);
      const unit = comparedUnit(item);
      if (!anchor || anchorInRange(anchor, item)) {
        return [];
      }

      return [violation(seed, item, `${anchor.id} lies outside the playlist's ${unit} range`)];
    });

    expect(found.length, report('rule 1', found)).toBe(0);
  });

  it('no anchor about its own artist', () => {
    const found = CARDS.flatMap(({ seed, item }) => {
      const own = anchorOf(item)?.artist === GUARD_ARTIST;

      return own ? [violation(seed, item, `${GUARD_ARTIST} anchor on ${GUARD_ARTIST} songs`)] : [];
    });

    expect(found.length, report('rule 2', found)).toBe(0);
  });

  it('rare links only: a playlist link never names a value most songs share', () => {
    const limit = Math.max(LINK_FLOOR, Math.floor(LINK_SHARE * GUARD_TRACKS.length));
    const found = CARDS.flatMap(({ seed, item }) => {
      const holders = commonLink(item);

      return holders !== null && holders > limit
        ? [violation(seed, item, `link value held by ${holders} songs (limit ${limit})`)]
        : [];
    });

    expect(found.length, report('rule 3', found)).toBe(0);
  });

  it('no echo: a did-you-know touches none of its own card facts', () => {
    const found = CARDS.flatMap(({ seed, item }) => {
      const echoed = (item.chosen?.touches ?? []).filter((touch) =>
        item.facts.some((fact) => sameFact(fact, touch)),
      );

      return echoed.length > 0
        ? [violation(seed, item, `touches own facts: ${echoed.map((fact) => fact.key).join(',')}`)]
        : [];
    });

    expect(found.length, report('rule 4', found)).toBe(0);
  });

  it('one of each kind: no quiz shows two did-you-knows of the same kind', () => {
    const found = SEEDS.flatMap((seed) => {
      const own = CARDS.filter((card) => card.seed === seed);
      const kinds = own.flatMap(({ item }) => item.chosen?.kindKey ?? []);
      const first = own[0];

      return first && kinds.length !== new Set(kinds).size
        ? [violation(seed, first.item, `repeated kind in ${kinds.join(', ')}`)]
        : [];
    });

    expect(found.length, report('rule 5', found)).toBe(0);
  });

  it('one card per song fact: no two cards in a quiz share a song fact', () => {
    const sharing = SEEDS.map((seed) => {
      const items = quizOf(seed);

      return items.filter((item) => items.some((other) => sharesFact(item, other))).length;
    });
    const average = sharing.reduce((sum, count) => sum + count, 0) / SEEDS.length;
    const worst = sharing.filter((count) => count > 0).length;

    expect(worst, `rule 6: ${average.toFixed(2)} cards share a fact on average`).toBe(0);
  });

  it('no fact anchors: a card never rests on a statement with no song in it', () => {
    const found = CARDS.flatMap(({ seed, item }) =>
      anchorOf(item)?.kind === ANCHOR_KIND.fact
        ? [violation(seed, item, 'fact anchor makes a card')]
        : [],
    );

    expect(found.length, report('rule 8', found)).toBe(0);
  });

  it('close calls only: an amount anchor card compares only numbers within factor 2', () => {
    const found = CARDS.flatMap(({ seed, item }) => {
      const anchor = anchorOf(item);
      if (!anchor || anchor.kind === ANCHOR_KIND.year) {
        return [];
      }
      const far = comparedMeasures(item).filter((value) => !withinRatio(anchor, value));

      return far.length > 0
        ? [violation(seed, item, `${anchor.id} compared with ${far.join(', ')}`)]
        : [];
    });

    expect(found.length, report('rule 9', found)).toBe(0);
  });

  it('no card uses a year fact on a track without a MusicBrainz date', () => {
    const found = CARDS.flatMap(({ seed, item }) => {
      const usesYear = item.facts.some(
        (fact) => UNDATED_NUMBERS.includes(fact.trackNumber) && fact.key === FACT_KEY.year,
      );

      return usesYear ? [violation(seed, item, 'year of an undated track')] : [];
    });

    expect(found.length, report('rule 10', found)).toBe(0);
  });

  it('a based-on card never offers its own song', () => {
    const found = CARDS.flatMap(({ seed, item }) => {
      const finding = item.finding;
      if (finding?.checkId !== CHECK_ID.basedOn) {
        return [];
      }
      const song = GUARD_TRACKS.find((track) => track.number === finding.trackNumbers[0]);
      const shown =
        finding.answer.format === CARD_FORMAT.single
          ? finding.answer.options.map((option) => option.label)
          : [finding.slots.original ?? ''];
      const ownBase = baseTitle(song?.title ?? '');
      const own = shown.filter((label) => baseTitle(label) === ownBase);

      return own.length > 0 ? [violation(seed, item, `offers its own song ${own[0]}`)] : [];
    });

    expect(found.length, report('rule 11', found)).toBe(0);
  });

  it('at most one card per family: a quiz never shows two sides of one idea', () => {
    const found = SEEDS.flatMap((seed) => {
      const own = CARDS.filter((card) => card.seed === seed);
      const families = own.flatMap(({ item }) => {
        const checkId = item.finding?.checkId;

        return checkId ? (TEMPLATES.checkFamilies[checkId] ?? checkId) : [];
      });
      const first = own[0];

      return first && families.length !== new Set(families).size
        ? [violation(seed, first.item, `repeated family in ${families.join(', ')}`)]
        : [];
    });

    expect(found.length, report('rule 12', found)).toBe(0);
  });

  it('no link names a pair a card shows together', () => {
    const found = CARDS.flatMap(({ seed, item }) => {
      const { chosen } = item;
      const pair = (chosen?.touches ?? []).map((touch) => touch.trackNumber);
      if (chosen?.tier !== DYK_TIER.playlistLink) {
        return [];
      }
      const shown = CARDS.some(
        (other) =>
          other.seed === seed &&
          pair.every((number) => other.item.finding?.trackNumbers.includes(number)),
      );

      return shown ? [violation(seed, item, `link repeats pair ${pair.join('+')}`)] : [];
    });

    expect(found.length, report('rule 13', found)).toBe(0);
  });

  it('no card text shows a sharp spelling musicians avoid', () => {
    const sharp = /\bA# |\bD# major|\bG# major|\bC# major|\bD# minor/;
    const found = CARDS.flatMap(({ seed, item }) => {
      const { card, reveal } = item.stored;
      const texts = [
        card.text,
        reveal.explanation,
        reveal.didYouKnow?.text ?? '',
        ...(card.options ?? []).map((one) => one.label),
      ];
      const bad = texts.find((text) => sharp.test(text));

      return bad ? [violation(seed, item, `sharp spelling in "${bad}"`)] : [];
    });

    expect(found.length, report('rule 14', found)).toBe(0);
  });

  it('parent and siblings cards are false only on a close gap', () => {
    const found = CARDS.flatMap(({ seed, item }) => {
      const finding = item.finding;
      const range = finding ? CLOSE_GAPS[finding.checkId] : undefined;
      if (!range || finding?.answer.format !== CARD_FORMAT.swipe || finding.answer.truth) {
        return [];
      }
      const [older, newer] = finding.trackNumbers.map(
        (number) => GUARD_TRACKS.find((track) => track.number === number)?.year ?? 0,
      ) as [number, number];
      const gap = newer - older;
      const close = gap >= range.falseFrom && gap <= range.falseUpTo;

      return close ? [] : [violation(seed, item, `false card at a gap of ${gap} years`)];
    });

    expect(found.length, report('rule 15', found)).toBe(0);
  });

  it('clue rate: most quizzes plant a clue', () => {
    const withClue = CLUE_SEEDS.filter((seed) =>
      quizOf(seed).some((item) => item.chosen?.tier === DYK_TIER.clue),
    );
    const rate = withClue.length / CLUE_SEEDS.length;

    expect(rate, `rule 7: clue rate ${rate}`).toBeGreaterThanOrEqual(MIN_CLUE_RATE);
  });
});
