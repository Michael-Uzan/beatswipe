import { describe, expect, it } from 'vitest';

import { TOPIC } from '@beatswipe/shared';

import { DYK_TIER } from '../../consts/arrange.consts';
import { CHECK_ID, FACT_KEY } from '../../consts/templates.consts';
import type { Anchor } from '../../types/anchor.types';
import type { Finding, QuizTrack } from '../../types/templates.types';
import { createRng } from '../../utils/random.utils';
import { TEST_BAND, TEST_ROUND } from '../../templates/anchors/anchors.fixtures';
import { quizTrack } from '../../templates/checks/checks.fixtures';
import { songFinding, swipeAnswer } from '../../templates/checks/checks.utils';
import { RENDER_ANCHORS } from '../../templates/render/render.fixtures';
import { arrangeContext } from './arrange.fixtures';
import { candidatesFor } from './candidates';

const RNG = createRng('dyk');
const WIKI_URL = 'https://en.wikipedia.org/wiki/Bohemian_Rhapsody';
const BARE_START = 'Despite its length, the single topped the UK chart for nine weeks.';
const PRONOUN_START = 'It topped the UK chart for nine weeks.';

function bohemian(overrides: Partial<QuizTrack> = {}): QuizTrack {
  return quizTrack(1, {
    title: 'Bohemian Rhapsody',
    artist: 'Queen',
    year: 1975,
    wiki: { url: WIKI_URL, facts: [BARE_START, PRONOUN_START] },
    ...overrides,
  });
}

function cardOf(tracks: QuizTrack[], overrides: Partial<Finding> = {}): Finding {
  const finding = songFinding({
    checkId: CHECK_ID.decadeSong,
    topic: TOPIC.releaseHistory,
    tracks,
    answer: swipeAnswer(true),
    slots: {},
    usedFacts: [],
  });

  return { ...finding, ...overrides };
}

function ctxOf(tracks: QuizTrack[], anchors: Anchor[] = []) {
  return arrangeContext({ tracks, anchors, rng: RNG });
}

describe('candidatesFor', () => {
  it('a sentence with no song name is never shown bare', () => {
    const track = bohemian();
    const wiki = candidatesFor(cardOf([track]), ctxOf([track])).filter(
      (candidate) => candidate.tier === DYK_TIER.wiki,
    );

    expect(wiki.map((candidate) => candidate.text)).toEqual([
      '"Bohemian Rhapsody" topped the UK chart for nine weeks.',
    ]);
    expect(wiki[0]?.sourceUrl).toBe(WIKI_URL);
  });

  it('keeps a sentence that already names the song or its artist', () => {
    const named = 'Queen played it live at every show for years.';
    const track = bohemian({ wiki: { url: WIKI_URL, facts: [named] } });
    const texts = candidatesFor(cardOf([track]), ctxOf([track])).map((item) => item.text);

    expect(texts).toContain(named);
  });

  it('a quoted title still has to be named by a wiki sentence', () => {
    const unnamed = 'The band recorded the album at Hansa Studios near the Berlin Wall.';
    const named = 'Heroes was recorded at Hansa Studios near the Berlin Wall.';
    const facts = { url: WIKI_URL, facts: [unnamed, named] };
    const texts = (label: string): string[] => {
      const track = bohemian({ title: '"Heroes"', label, artist: 'David Bowie', wiki: facts });

      return candidatesFor(cardOf([track]), ctxOf([track]))
        .filter((candidate) => candidate.tier === DYK_TIER.wiki)
        .map((candidate) => candidate.text);
    };

    expect(texts('"Heroes"')).toEqual([named]);
    expect(texts('""Heroes""')).toEqual([named]);
  });

  it('marks what a wiki sentence reveals on every track of the card', () => {
    const track = bohemian({ wiki: { url: WIKI_URL, facts: ['Queen made it in 1975.'] } });
    const other = quizTrack(2);
    const found = candidatesFor(cardOf([track, other]), ctxOf([track, other]));

    expect(found[0]?.touches).toEqual([
      { trackNumber: 1, key: FACT_KEY.year },
      { trackNumber: 2, key: FACT_KEY.year },
    ]);
  });

  it('matches the short title cards use, not the stored remaster title', () => {
    const named = 'Zombie was written in response to a bombing.';
    const track = quizTrack(1, {
      title: 'Zombie (Remastered 2017)',
      label: '"Zombie"',
      artist: 'Cranberries',
      wiki: { url: WIKI_URL, facts: [named] },
    });
    const texts = candidatesFor(cardOf([track]), ctxOf([track])).map((item) => item.text);

    expect(texts).toContain(named);
  });

  it('an anchor card offers its own anchor first', () => {
    const track = bohemian();
    const card = cardOf([track], { anchorId: TEST_ROUND.id });
    const [first] = candidatesFor(card, ctxOf([track], RENDER_ANCHORS));

    expect(first).toEqual({
      text: TEST_ROUND.didYouKnow,
      sourceUrl: TEST_ROUND.sources[0]?.url,
      tier: DYK_TIER.anchor,
      touches: [],
      seenKey: TEST_ROUND.didYouKnow,
    });
  });

  it('a song card never gets another anchor fact', () => {
    const track = bohemian();
    const texts = candidatesFor(cardOf([track]), ctxOf([track], RENDER_ANCHORS)).map(
      (candidate) => candidate.text,
    );

    expect(texts).not.toContain(TEST_BAND.didYouKnow);
    expect(texts).not.toContain(TEST_ROUND.didYouKnow);
  });

  it('a home-note card explains A 440 first, and only that check does', () => {
    const track = bohemian({ key: { tonic: 'A', mode: 'minor' } });
    const sentence = 'Orchestras tune to A (440 Hz) so every instrument plays in tune together.';
    const tuning = cardOf([track], { checkId: CHECK_ID.tuningNote });
    const [first] = candidatesFor(tuning, ctxOf([track]));
    const others = Object.values(CHECK_ID)
      .filter((checkId) => checkId !== CHECK_ID.tuningNote)
      .flatMap((checkId) => candidatesFor(cardOf([track], { checkId }), ctxOf([track])));

    expect(first).toEqual({
      text: sentence,
      sourceUrl: 'https://en.wikipedia.org/wiki/A440_(pitch_standard)',
      tier: DYK_TIER.anchor,
      touches: [],
      seenKey: sentence,
    });
    expect(others.map((candidate) => candidate.text)).not.toContain(sentence);
  });

  it('a cover names its original and says it touches the original', () => {
    const track = bohemian({ wiki: null, isCover: true, basedOn: ['Old One'] });
    const [first] = candidatesFor(cardOf([track]), ctxOf([track]));

    expect(first?.tier).toBe(DYK_TIER.original);
    expect(first?.text).toContain('Old One');
    expect(first?.text).toContain('"Bohemian Rhapsody"');
    expect(first?.touches).toContainEqual({ trackNumber: 1, key: FACT_KEY.basedOn });
  });

  it('the original is named by its short title, never with brackets or doubled quotes', () => {
    const track = bohemian({ wiki: null, basedOn: ['Are You My Woman? (Tell Me So)'] });
    const [first] = candidatesFor(cardOf([track]), ctxOf([track]));

    expect(first?.text).toContain('"Are You My Woman?"');
    expect(first?.text).not.toContain('Tell Me So');
    expect(first?.text).not.toContain('""');
  });

  it('candidates come best tier first', () => {
    const track = bohemian({ chorus: ['Mama, just killed a man'], basedOn: ['Old One'] });
    const mate = quizTrack(2, { year: 1975 });
    const tiers = candidatesFor(cardOf([track]), ctxOf([track, mate])).map((item) => item.tier);

    expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
    expect(new Set(tiers).size).toBeGreaterThan(2);
  });

  it('a song with nothing connected gives no candidates', () => {
    const track = quizTrack(1, { durationSec: 0 });

    expect(candidatesFor(cardOf([track]), ctxOf([track]))).toEqual([]);
  });

  it('a link never names the pair its own card asks about', () => {
    const first = quizTrack(3, { artist: 'Same' });
    const second = quizTrack(4, { artist: 'Same' });
    const links = candidatesFor(cardOf([first, second]), ctxOf([first, second])).filter(
      (candidate) => candidate.tier === DYK_TIER.playlistLink,
    );

    expect(links).toEqual([]);
  });
});
