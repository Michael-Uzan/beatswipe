import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { ANCHOR_CHECKS } from '../anchors/anchorChecks';
import { SONG_CHECKS } from '../checks/allChecks';
import { contextOf } from '../checks/checks.fixtures';
import { cardSlots } from '../render/cardSlots';
import { fillSlots } from '../render/fillSlots';
import { RENDER_ANCHORS, RICH_TRACKS } from '../render/render.fixtures';
import { wordingFor } from '../render/wordingFor';
import type { Finding, Wording } from '../../types/templates.types';
import { MEASURE_UNIT } from '../../consts/anchor.consts';
import { CHECK_ID } from '../../consts/templates.consts';
import { ANCHOR_WORDING, SONG_WORDING } from './allWording';
import { LYRICS_WORDING } from './lyrics.wording.consts';

const SEEDS = ['seed-1', 'seed-2', 'seed-3', 'seed-4', 'seed-5', 'seed-6'];

function richFindings(): Finding[] {
  return SEEDS.flatMap((seed) => {
    const ctx = { ...contextOf(RICH_TRACKS, seed), anchors: RENDER_ANCHORS };

    return [...SONG_CHECKS, ...ANCHOR_CHECKS].flatMap((check) => check(ctx));
  });
}

function allEntries(): [string, Wording][] {
  const song = Object.entries(SONG_WORDING).flatMap(([checkId, formats]) =>
    Object.entries(formats).map(([format, wording]): [string, Wording] => [
      `${checkId}.${format}`,
      wording,
    ]),
  );
  const anchor = Object.entries(ANCHOR_WORDING).flatMap(([unit, comparisons]) =>
    Object.entries(comparisons).flatMap(([comparison, formats]) =>
      Object.entries(formats).map(([format, wording]): [string, Wording] => [
        `${unit}.${comparison}.${format}`,
        wording,
      ]),
    ),
  );

  return [...song, ...anchor];
}

describe('wording tables', () => {
  const findings = richFindings();

  it('each check × format has 2 to 4 prompts', () => {
    for (const [key, wording] of allEntries()) {
      expect(wording.prompts.length, key).toBeGreaterThanOrEqual(2);
      expect(wording.prompts.length, key).toBeLessThanOrEqual(4);
    }
  });

  it('every prompt of every check and format renders with fixture slots', () => {
    for (const finding of findings) {
      const wording = wordingFor(finding);
      const slots = cardSlots(finding, RICH_TRACKS);
      for (const template of [...wording.prompts, wording.explanation]) {
        expect(() => fillSlots(template, slots), `${finding.checkId}: ${template}`).not.toThrow();
      }
    }
  });

  it('every song check has wording for each format it emits, and the fixture reaches it', () => {
    const songIds = new Set(Object.values(CHECK_ID).filter((id) => !id.startsWith('anchor')));
    const reached = new Set(
      findings.filter((finding) => finding.anchorId === null).map((finding) => finding.checkId),
    );

    expect([...songIds].filter((id) => !reached.has(id))).toEqual([]);
  });

  it('a swipe prompt never shows the value it asks about', () => {
    const swipes = findings.filter((finding) => finding.answer.format === CARD_FORMAT.swipe);
    for (const finding of swipes) {
      const leaky = ['bpm', 'value', 'writers', 'measureValue', 'n'].filter(
        (name) => name !== 'n' || finding.slots.comparison !== 'fitsTimes',
      );
      for (const prompt of wordingFor(finding).prompts) {
        for (const name of leaky) {
          expect(prompt.includes(`{${name}}`), `${finding.checkId}: ${prompt}`).toBe(false);
        }
      }
    }
  });

  it('no multi prompt gives away how many are correct, except the pair questions', () => {
    const pairOnly = ['sharedKey.multi', 'sharedWriter.multi'];
    const multis = allEntries().filter(
      ([key]) => key.endsWith('.multi') && !pairOnly.includes(key),
    );

    expect(multis.length).toBeGreaterThan(0);
    for (const [key, wording] of multis) {
      expect(new Set(wording.prompts).size, key).toBe(wording.prompts.length);
      for (const prompt of wording.prompts) {
        expect(prompt.endsWith('? Pick all that fit.'), `${key}: ${prompt}`).toBe(true);
        expect(prompt, key).not.toMatch(/\b(two|three|four|both|pair)\b/i);
      }
    }
  });

  it('no check counts chorus words', () => {
    const counted = findings.filter(
      (finding) =>
        ['fewWords', 'mostLove'].includes(finding.checkId) ||
        Object.values(finding.slots).some((value) =>
          value.includes('different words in its chorus'),
        ),
    );

    expect(counted).toEqual([]);
    expect(Object.keys(CHECK_ID)).not.toContain('fewWords');
    expect(Object.values(MEASURE_UNIT)).not.toContain('different words in its chorus');
  });

  it('no lyrics prompt leaves the player guessing that the quote is a chorus', () => {
    const entries = Object.values(LYRICS_WORDING).flatMap((formats) => Object.values(formats));

    expect(entries.length).toBeGreaterThan(0);
    for (const prompt of entries.flatMap((wording) => wording.prompts)) {
      expect(prompt).toMatch(/chorus lyrics/i);
    }
  });

  it('every generation prompt states the birth years', () => {
    for (const [format, wording] of Object.entries(SONG_WORDING.generation ?? {})) {
      for (const prompt of wording.prompts) {
        expect(prompt.includes('{generationYears}'), `${format}: ${prompt}`).toBe(true);
      }
    }
  });

  it('threshold cards state their threshold', () => {
    const required: [keyof typeof SONG_WORDING, string][] = [
      ['ageAnchorLegal', '{legalAge}'],
      ['runTempo', '{above}'],
      ['cprTempo', '{min}'],
      ['cprTempo', '{max}'],
      ['houseTempo', '{min}'],
      ['houseTempo', '{max}'],
      ['parent', '{parentGap}'],
      ['siblings', '{siblingsGap}'],
    ];
    for (const [checkId, slot] of required) {
      for (const prompt of SONG_WORDING[checkId]?.swipe?.prompts ?? []) {
        expect(prompt.includes(slot), `${checkId} ${slot}: ${prompt}`).toBe(true);
      }
    }
  });
});
