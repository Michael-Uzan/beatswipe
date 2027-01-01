import { describe, expect, it } from 'vitest';

import { CARD_FORMAT } from '@beatswipe/shared';

import { CHECK_ID } from '../../consts/templates.consts';
import type { Finding, QuizTrack } from '../../types/templates.types';
import { contextOf, quizTrack } from './checks.fixtures';
import { chorusTrack } from './chorus.fixtures';
import { fingerprintOf } from '../fingerprint';
import { fillBlank, sharedBlank, whichChorus } from './chorusChecks';

function singleOf(finding: Finding | undefined): { labels: string[]; correct: string | undefined } {
  if (finding?.answer.format !== CARD_FORMAT.single) {
    throw new Error('expected a single-choice finding');
  }
  const { options, correctId } = finding.answer;

  return {
    labels: options.map((option) => option.label),
    correct: options.find((option) => option.id === correctId)?.label,
  };
}

const FOUR = [
  chorusTrack(1, 'sunday'),
  chorusTrack(2, 'redDoor'),
  chorusTrack(3, 'gardenWall'),
  chorusTrack(4, 'manyWords'),
];

describe('whichChorus', () => {
  it('the single card names the owner of the shown chorus among other songs', () => {
    const findings = whichChorus(contextOf([...FOUR, quizTrack(5)]));
    const single = findings.find(
      (finding) => finding.answer.format === CARD_FORMAT.single && finding.trackNumbers[0] === 2,
    );
    const { labels, correct } = singleOf(single);

    expect(correct).toBe('"Song 2"');
    expect(labels).not.toContain('"Song 5"');
    expect(single?.slots.chorus).toBe(
      'Knocking on the red door / Waiting with my hands in the rain',
    );
  });

  it("a false swipe shows another track's chorus", () => {
    const falseSwipe = whichChorus(contextOf(FOUR)).find(
      (finding) => finding.answer.format === CARD_FORMAT.swipe && !finding.answer.truth,
    );

    expect(falseSwipe?.trackNumbers).toHaveLength(2);
    expect(falseSwipe?.slots.chorus).not.toBe('');
  });
});

// Every song a card shows, offers or reveals.
function namedOn({ slots, answer }: Finding): string {
  const labels = answer.format === CARD_FORMAT.single ? answer.options.map((one) => one.label) : [];

  return [slots.track, slots.owner, ...labels].join(' ');
}

function titled(number: number, title: string, chorus: string[]): QuizTrack {
  return quizTrack(number, { title, label: `"${title}"`, chorus });
}

describe('whichChorus and the title', () => {
  const seeds = Array.from({ length: 20 }, (_, index) => `giveaway-${index}`);

  function findingsOf(tracks: QuizTrack[]): Finding[] {
    return seeds.flatMap((seed) => whichChorus(contextOf(tracks, seed)));
  }

  it('does not quote a chorus that nearly spells a song the card names', () => {
    const findings = findingsOf([titled(5, 'Chapati', ['Chapti', 'Chapti']), ...FOUR]);
    const quoting = findings.filter(({ slots }) => slots.chorus?.includes('Chapti'));

    expect(quoting).toEqual([]);
    expect(findings.some((finding) => namedOn(finding).includes('Chapati'))).toBe(true);
  });

  it('does not offer or name another song whose title is in the shown chorus', () => {
    const findings = findingsOf([titled(5, 'Garden Wall', ['Nothing to see here']), ...FOUR]);
    const quoting = findings.filter(({ slots }) => slots.chorus?.includes('garden wall'));

    expect(quoting.length).toBeGreaterThan(0);
    expect(quoting.filter((finding) => namedOn(finding).includes('Garden Wall'))).toEqual([]);
  });

  it('does not drop a chorus because a short title resembles a common word', () => {
    const tracks = [titled(5, 'Mine', ['Give me an hour', 'Time on the line']), ...FOUR];
    const own = findingsOf(tracks).filter(({ slots }) => slots.chorus?.includes('Time on'));

    expect(own.some(({ answer }) => answer.format === CARD_FORMAT.single)).toBe(true);
    expect(own.some(({ slots }) => slots.track === '"Mine"')).toBe(true);
  });
});

describe('fillBlank', () => {
  it('a distractor that also appears in the line is never used', () => {
    const tracks = [
      chorusTrack(1, 'thunderRoad'),
      chorusTrack(2, 'thunderSea'),
      chorusTrack(3, 'redDoor'),
      chorusTrack(4, 'gardenWall'),
    ];
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      for (const finding of fillBlank(contextOf(tracks, seed))) {
        const { labels, correct } = singleOf(finding);
        const lineWords = (finding.slots.blanked ?? '').toLowerCase();
        const distractors = labels.filter((label) => label !== correct);

        expect(new Set(labels).size).toBe(4);
        expect(distractors.every((word) => !lineWords.includes(word))).toBe(true);
        expect(lineWords).toContain('___');
      }
    }
  });
});

describe('fillBlank and the title', () => {
  const others = [
    chorusTrack(2, 'redDoor'),
    chorusTrack(3, 'gardenWall'),
    chorusTrack(4, 'manyWords'),
  ];
  const seeds = Array.from({ length: 40 }, (_, index) => `title-${index}`);

  it("never hides a word from the song's own title or label", () => {
    const titled = quizTrack(1, {
      title: 'Thunder Road',
      label: '"Motorway" (Artist 1)',
      chorus: chorusTrack(1, 'thunderRoad').chorus,
    });
    const hidden = seeds.flatMap((seed) =>
      fillBlank(contextOf([titled, ...others], seed))
        .filter((finding) => finding.trackNumbers[0] === 1)
        .map((finding) => singleOf(finding).correct ?? ''),
    );

    expect(hidden).toHaveLength(seeds.length);
    expect(hidden.filter((word) => ['thunder', 'motorway'].includes(word))).toEqual([]);
  });

  it('a song with no other fair word gets no card', () => {
    const titled = quizTrack(1, { title: 'Lantern Loves', chorus: ['Lantern love', 'Love'] });
    const own = seeds.flatMap((seed) =>
      fillBlank(contextOf([titled, ...others], seed)).filter(
        (finding) => finding.trackNumbers[0] === 1,
      ),
    );

    expect(own).toEqual([]);
  });
});

describe('sharedBlank', () => {
  it('sharedBlank needs two or more choruses with the same word', () => {
    const shared = sharedBlank(
      contextOf([chorusTrack(1, 'thunderRoad'), chorusTrack(2, 'thunderSea'), ...FOUR.slice(1)]),
    );
    const lonely = sharedBlank(contextOf(FOUR));
    const { correct } = singleOf(shared[0]);

    expect(lonely).toEqual([]);
    expect(correct).toBe('thunder');
    expect(shared[0]?.trackNumbers.slice(0, 2)).toEqual([1, 2]);
    expect(shared[0]?.checkId).toBe(CHECK_ID.sharedBlank);
  });
});

const SEEDS = Array.from({ length: 40 }, (_, index) => `s${index}`);

// Songs 1-5 all sing "lantern"; 6 and 7 don't, so wrong words exist whichever three are shown.
function lanternSongs() {
  const lines = ['harbour', 'meadow', 'thunder', 'window', 'saddle'].map(
    (word) => `Lantern by the ${word}`,
  );
  const others = ['Copper kettle whistle', 'Velvet anchor garden'];

  return [...lines, ...others].map((line, index) => quizTrack(index + 1, { chorus: [line] }));
}

describe('sharedBlank song choice', () => {
  it('replays do not always show the same three of five songs, and never more than three', () => {
    const sets = SEEDS.map((seed) => sharedBlank(contextOf(lanternSongs(), seed))[0]?.trackNumbers);

    expect(sets.every((numbers) => numbers?.length === 3)).toBe(true);
    expect(new Set(sets.map((numbers) => numbers?.join())).size).toBeGreaterThan(3);
    expect(sets.flat()).toContain(5);
  });

  it('different song sets get different fingerprints', () => {
    const findings = SEEDS.flatMap((seed) => sharedBlank(contextOf(lanternSongs(), seed)));
    const sets = new Set(findings.map((finding) => finding.trackNumbers.join()));

    expect(new Set(findings.map(fingerprintOf)).size).toBe(sets.size);
  });

  it('a word in the title of a shown song is not offered for that song', () => {
    const tracks = lanternSongs().map((track, index) =>
      index < 4 ? { ...track, title: 'Lanterns', label: '"Lanterns"' } : track,
    );

    const answers = SEEDS.flatMap((seed) => sharedBlank(contextOf(tracks, seed))).map(
      (finding) => singleOf(finding).correct,
    );

    expect(answers).not.toContain('lantern');
  });
});

describe('missing-word options', () => {
  const chorus = ['Nine lanterns never burning, always 1999 again'];
  const tracks = [
    quizTrack(1, { chorus }),
    quizTrack(2, { chorus }),
    quizTrack(3, { chorus: ['Seven sailors simply waiting, forever singing slowly'] }),
    quizTrack(4, { chorus: ['Twenty rivers running, together whenever falling'] }),
  ];
  const banned = [
    ...['nine', 'never', 'always', '1999', 'again', 'seven', 'simply', 'forever'],
    ...['slowly', 'twenty', 'together', 'whenever'],
  ];

  it('number words and adverbs are neither the missing word nor a wrong option', () => {
    for (const seed of SEEDS) {
      const findings = [fillBlank, sharedBlank].flatMap((check) => check(contextOf(tracks, seed)));
      const labels = findings.flatMap((finding) => singleOf(finding).labels);

      expect(labels.length).toBeGreaterThan(0);
      expect(labels.filter((label) => banned.includes(label))).toEqual([]);
    }
  });
});
