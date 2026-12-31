import { describe, expect, it } from 'vitest';

import { KEY_MODE } from '../../consts/enrich.consts';
import { createRng } from '../../utils/random.utils';
import { basedOn } from '../checks/coverChecks';
import { contextOf, quizTrack } from '../checks/checks.fixtures';
import { sharedWriter } from '../checks/sharedWriterChecks';
import { tuningNote } from '../checks/keyChecks';
import { djMix } from '../checks/tempoChecks';
import { TEMPLATES } from '../../config/templates.config';
import { renderCard } from './renderCard';

const SWIPE_ONLY = 'swipe';

function explain(
  finding: Parameters<typeof renderCard>[0],
  tracks: Parameters<typeof contextOf>[0],
) {
  const stored = renderCard(finding, 'card-1', { tracks, rng: createRng('reveal'), anchors: [] });

  return stored.reveal.explanation;
}

function swipeOf<T extends { answer: { format: string } }>(findings: T[]): T {
  const found = findings.find((finding) => finding.answer.format === SWIPE_ONLY);
  if (!found) {
    throw new Error('expected a swipe finding');
  }

  return found;
}

describe('reveal wording', () => {
  it.each([
    ['F#', 'The home note of "Song 1" is F#, not A.'],
    ['A', 'The home note of "Song 1" is A.'],
    ['A#', 'The home note of "Song 1" is Bb, not A.'],
  ])('the home-note reveal answers in one line for %s, spelled like a musician', (tonic, line) => {
    const tracks = [quizTrack(1, { key: { tonic, mode: KEY_MODE.minor } })];
    const [finding] = tuningNote(contextOf(tracks));

    expect(finding && explain(finding, tracks)).toBe(line);
  });

  it('the home-note card never brings up 440 or orchestras', () => {
    const tracks = [quizTrack(1, { key: { tonic: 'F#', mode: KEY_MODE.minor } })];
    const [finding] = tuningNote(contextOf(tracks));
    if (!finding) {
      throw new Error('expected a tuning-note finding');
    }

    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
      const ctx = { tracks, rng: createRng(seed), anchors: [] };
      const { card, reveal } = renderCard(finding, 'card-1', ctx);

      expect(['"Song 1"\'s home note is A.', 'The home note of "Song 1" is A.']).toContain(
        card.text,
      );
      expect(`${card.text} ${reveal.explanation}`).not.toMatch(/440|rchestra/);
    }
  });

  it('the shared-writer reveal names every shared writer, singer first', () => {
    const crew = ['Max Martin', 'Shellback', 'Taylor Swift'];
    const tracks = [
      quizTrack(1, { writers: crew, artist: 'Taylor Swift' }),
      quizTrack(2, { writers: crew, artist: 'Taylor Swift' }),
    ];
    const finding = swipeOf(sharedWriter(contextOf(tracks)));

    expect(explain(finding, tracks)).toBe(
      'Taylor Swift wrote both, with Max Martin and Shellback.',
    );
  });

  it('a shared writer who is not the singer keeps the plain wording', () => {
    const tracks = [
      quizTrack(1, { writers: ['Max Martin', 'Ann'], artist: 'Ann' }),
      quizTrack(2, { writers: ['Max Martin', 'Bo'], artist: 'Bo' }),
    ];
    const finding = swipeOf(sharedWriter(contextOf(tracks)));

    expect(explain(finding, tracks)).toBe('Max Martin is credited on both.');
  });

  it('the based-on reveal names the original by its short title, in single quotes of its own', () => {
    const tracks = [quizTrack(1, { basedOn: ['Are You My Woman? (Tell Me So)'] })];
    const finding = swipeOf(basedOn(contextOf(tracks)));
    const text = explain(finding, tracks);

    expect(text).toContain('"Are You My Woman?"');
    expect(text).not.toContain('Tell Me So');
    expect(text).not.toContain('""');
  });

  it('the DJ-mix reveal states the blend rule', () => {
    const tracks = [
      quizTrack(1, { bpm: 120, key: { tonic: 'C', mode: KEY_MODE.major } }),
      quizTrack(2, { bpm: 121, key: { tonic: 'G', mode: KEY_MODE.major } }),
    ];
    const finding = swipeOf(djMix(contextOf(tracks)));
    const pct = TEMPLATES.margins.djMixSmoothPct;

    expect(explain(finding, tracks)).toMatch(
      new RegExp(
        `Smooth blend: tempos within ${pct}% and keys next to each other on the Camelot wheel\\.$`,
      ),
    );
  });
});
