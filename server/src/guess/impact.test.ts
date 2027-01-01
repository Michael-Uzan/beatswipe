import { describe, expect, it } from 'vitest';

import { impactOf } from './impact';

const URL = 'https://en.wikipedia.org/wiki/Invented_Song';
const OPENING = '"Paper Lanterns" is a song that won a Grammy and peaked at number one.';
const CHART = 'The song peaked at number three in Norway.';
const AWARD = 'It won a Grammy Award for the band in the spring.';
const SALES = 'The single was certified gold in Norway.';
const RADIO = 'Local radio played it every hour that summer.';

function fromText(...sentences: string[]) {
  const wiki = { extract: [OPENING, ...sentences].join(' '), url: URL };

  return impactOf({ wiki, coverCount: null, viewCount: null })?.text ?? null;
}

function fromCounts(coverCount: number | null, viewCount: number | null) {
  return impactOf({ wiki: null, coverCount, viewCount });
}

describe('impactOf: Wikipedia sentences', () => {
  it('does not let a weaker kind win because it comes first in the article', () => {
    expect(fromText(RADIO, SALES, AWARD, CHART)).toBe(CHART);
    expect(fromText(RADIO, SALES, AWARD)).toBe(AWARD);
    expect(fromText(RADIO, SALES)).toBe(SALES);
    expect(fromText(RADIO)).toBe(RADIO);
  });

  it('does not lose the source link', () => {
    const wiki = { extract: `${OPENING} ${CHART}`, url: URL };

    expect(impactOf({ wiki, coverCount: 9, viewCount: null })).toEqual({
      text: CHART,
      sourceUrl: URL,
    });
  });

  it('does not use the opening definition of the article', () => {
    expect(fromText()).toBeNull();
    expect(fromText(`\n${RADIO}`)).toBe(RADIO);
  });

  it('does not miss a sentence in a later paragraph or split one at "No. 1"', () => {
    const sentence = 'The single reached No. 1 in Iceland.';

    expect(fromText(`It was recorded in a barn.\n\n${sentence}`)).toBe(sentence);
  });

  it.each([
    'Another version peaked at number two in Norway.',
    'Later covers of it reached the charts in Norway.',
    'It was covered by a choir that won an award.',
    'The single failed to chart in Norway.',
    'It did not reach the radio in Norway.',
    'It was not certified anywhere in Europe.',
    'This won the band an award in the spring.',
    `The song peaked at number three ${'in the north '.repeat(16)}of Norway.`,
  ])('does not show the unusable sentence: %s', (sentence) => {
    expect(fromText(sentence)).toBeNull();
  });

  it.each([
    'The chartreuse sleeve was painted by hand.',
    'The sleeve shows a gold lantern on a table.',
    'The singer had wondered about the melody for years.',
    "The singer said they won't play it again.",
    'The verses are a stream of consciousness about rain.',
    'The guitarist later joined Radiohead for a night.',
    'It appears on side number 10 of the box set.',
  ])('does not take a lookalike word as impact: %s', (sentence) => {
    expect(fromText(sentence)).toBeNull();
  });

  it.each([
    'It spent a month in the top ten in Norway.',
    'It stayed in the Top 10 for a month.',
    'The single was a No. 1 hit in Iceland.',
    'The single has sold many copies in Norway.',
    'It passed a billion plays in the spring.',
    'It has been streamed widely since the spring.',
    'The single received heavy airplay in Norway.',
  ])('does not miss the impact in: %s', (sentence) => {
    expect(fromText(sentence)).toBe(sentence);
  });
});

describe('impactOf: other singers and radio releases', () => {
  it.each([
    "Lantern's recording of the song reached number six in the Norway chart.",
    'A rendition by a choir won an award in the spring.',
    'Two renditions reached the top ten in Norway.',
  ])('does not credit another recording to this song: %s', (sentence) => {
    expect(fromText(sentence)).toBeNull();
  });

  it.each([
    'It was released to radio as the third single in May.',
    'It was serviced to Norwegian radio stations on 3 May.',
    'The label sent it to adult contemporary radio in May.',
    'The track was sent to radio in May.',
    'The single was issued to college radio that spring.',
  ])('does not call being sent to radio an impact: %s', (sentence) => {
    expect(fromText(sentence)).toBeNull();
  });

  it.each([
    'Released to radio in May, it peaked at number three in Norway.',
    'It was sent to radio in May and won an award that year.',
    'It was serviced to radio after it was certified gold in Norway.',
  ])('does not lose a real impact that shares a radio release: %s', (sentence) => {
    expect(fromText(sentence)).toBe(sentence);
  });

  it.each([
    'In Norway, it was one of the most played songs on radio that decade.',
    'It became a staple of classic rock radio.',
  ])('does not drop real radio success: %s', (sentence) => {
    expect(fromText(sentence)).toBe(sentence);
  });
});

describe('impactOf: counts', () => {
  it('does not boast about fewer than 5 covers', () => {
    expect(fromCounts(5, null)).toEqual({
      text: 'MusicBrainz lists 5 covers of it.',
      sourceUrl: null,
    });
    expect(fromCounts(4, null)).toBeNull();
  });

  it('does not prefer views over enough covers, or drop views when covers are few', () => {
    expect(fromCounts(5, 50_000_000)?.text).toBe('MusicBrainz lists 5 covers of it.');
    expect(fromCounts(4, 50_000_000)?.text).toContain('YouTube views');
  });

  it('does not round views up or show them under 10 million', () => {
    expect(fromCounts(null, 12_900_000)).toEqual({
      text: 'The video in your playlist has 12 million YouTube views.',
      sourceUrl: null,
    });
    expect(fromCounts(null, 9_999_999)).toBeNull();
  });

  it.each([
    [999_999_999, '999 million'],
    [1_000_000_000, '1 billion'],
    [1_090_000_000, '1 billion'],
    [1_299_999_999, '1.2 billion'],
  ])('does not misword %d views', (views, amount) => {
    expect(fromCounts(null, views)?.text).toBe(
      `The video in your playlist has ${amount} YouTube views.`,
    );
  });
});
