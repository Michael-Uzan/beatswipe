import { describe, expect, it } from 'vitest';

import { DYK_KIND, DYK_TIER } from '../../consts/arrange.consts';
import { FACT_KEY } from '../../consts/templates.consts';
import { quizTrack } from '../../templates/checks/checks.fixtures';
import { createRng } from '../../utils/random.utils';
import { playlistLinks } from './playlistLinks';

const RNG = createRng('links');
const PROWLER = quizTrack(1, { title: "Prowler '88", year: 1988, artist: 'Iron Band' });
const WASTED = quizTrack(2, { title: 'Wasted Years', year: 1988, artist: 'Iron Band' });

describe('playlistLinks', () => {
  it('a playlist link names both songs and touches both years', () => {
    const years = playlistLinks([PROWLER], [PROWLER, WASTED], RNG).find((item) =>
      item.touches.some((fact) => fact.key === FACT_KEY.year),
    );

    expect(years?.tier).toBe(DYK_TIER.playlistLink);
    expect(years?.text).toContain(PROWLER.label);
    expect(years?.text).toContain(WASTED.label);
    expect(years?.touches).toEqual([
      { trackNumber: 1, key: FACT_KEY.year },
      { trackNumber: 2, key: FACT_KEY.year },
    ]);
  });

  it('a same-year link always says which year', () => {
    const texts = Array.from({ length: 20 }, (_, index) =>
      playlistLinks([PROWLER], [PROWLER, WASTED], createRng(`year-${index}`))
        .filter((item) => item.kindKey === DYK_KIND.linkYear)
        .map((item) => item.text),
    ).flat();

    expect(new Set(texts)).toEqual(
      new Set([
        `${PROWLER.label} and ${WASTED.label} both came out in 1988.`,
        `${PROWLER.label} and ${WASTED.label} are the same age: both from 1988.`,
      ]),
    );
  });

  it('links same artist, album and key too', () => {
    const key = { tonic: 'A', mode: 'minor' } as const;
    const first = quizTrack(1, { artist: 'Same', album: 'LP', key });
    const second = quizTrack(2, { artist: 'Same', album: 'LP', key });
    const kinds = playlistLinks([first], [first, second], RNG).flatMap((item) =>
      item.touches.map((fact) => fact.key),
    );

    expect(new Set(kinds)).toEqual(new Set([FACT_KEY.album, FACT_KEY.key, FACT_KEY.artist]));
  });

  it('does not link songs that differ or have unknown years', () => {
    const lone = quizTrack(1, { year: null });
    const other = quizTrack(2, { year: null });

    expect(playlistLinks([lone], [lone, other], RNG)).toEqual([]);
  });

  it('reports a pair once when both songs are on the card', () => {
    const years = playlistLinks([PROWLER, WASTED], [PROWLER, WASTED], RNG).filter((item) =>
      item.touches.some((fact) => fact.key === FACT_KEY.year),
    );

    expect(years).toHaveLength(1);
  });

  it('a link on a value most of the playlist shares is not offered', () => {
    const same = Array.from({ length: 15 }, (_, index) =>
      quizTrack(index + 1, { artist: 'Solo', album: index < 5 ? 'Big LP' : `LP ${index}` }),
    );
    const kinds = playlistLinks([same[0] ?? PROWLER], same, RNG).flatMap((item) =>
      item.touches.map((fact) => fact.key),
    );

    expect(kinds).not.toContain(FACT_KEY.artist);
    expect(kinds).not.toContain(FACT_KEY.album);
  });

  it('a link on a rare value is still offered', () => {
    const mixed = Array.from({ length: 15 }, (_, index) =>
      quizTrack(index + 1, { album: index < 3 ? 'Small LP' : `LP ${index}` }),
    );
    const kinds = playlistLinks([mixed[0] ?? PROWLER], mixed, RNG).flatMap((item) =>
      item.touches.map((fact) => fact.key),
    );

    expect(kinds).toContain(FACT_KEY.album);
  });

  it('names each link by its relation', () => {
    const [album] = playlistLinks(
      [quizTrack(1, { artist: 'A', album: 'LP' })],
      [quizTrack(1, { artist: 'A', album: 'LP' }), quizTrack(2, { artist: 'B', album: 'LP' })],
      RNG,
    );

    expect(album?.kindKey).toBe(DYK_KIND.linkAlbum);
  });

  it('a link never names two songs another card already shows together', () => {
    const first = quizTrack(3, { artist: 'Same' });
    const second = quizTrack(4, { artist: 'Same' });
    const pool = [first, second];

    expect(playlistLinks([first], pool, RNG, [[3, 4]])).toEqual([]);
    expect(playlistLinks([first], pool, RNG, [[3, 5]])).not.toEqual([]);
  });
});
