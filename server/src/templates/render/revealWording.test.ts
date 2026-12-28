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
  it('the tuning-note reveal says why A 440 matters', () => {
    const tracks = [quizTrack(1, { key: { tonic: 'A', mode: KEY_MODE.minor } })];
    const [finding] = tuningNote(contextOf(tracks));

    expect(finding && explain(finding, tracks)).toMatch(
      /Orchestras tune to A \(440 Hz\) so every instrument plays in tune together\.$/,
    );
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
