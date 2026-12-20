import { ENRICH } from '../config/enrich.config';
import type { WikiData } from '../types/enrich.types';
import type { WikiPage } from '../types/wikipedia.types';
import { splitArtistCredit } from '../utils/artist.utils';
import { baseTitle, normalizeForCompare } from '../utils/text.utils';

const QUALIFIED_TITLE = /^(.*?)\s*\(([^)]*)\)$/;
const SONG_QUALIFIER = /\b(song|single)\b/i;

function splitTitle(pageTitle: string): { base: string; qualifier: string } {
  const match = QUALIFIED_TITLE.exec(pageTitle);

  return { base: match?.[1] ?? pageTitle, qualifier: match?.[2] ?? '' };
}

function mentionsArtist(text: string, artist: string): boolean {
  const haystack = ` ${normalizeForCompare(text)} `;
  const parts = splitArtistCredit(artist).map(normalizeForCompare);

  return parts.some((part) => part.length > 1 && haystack.includes(` ${part} `));
}

// Cut at the last sentence end that fits, so a card never quotes half a sentence.
function trimExtract(extract: string): string {
  if (extract.length <= ENRICH.maxWikiExtractChars) {
    return extract;
  }
  const head = extract.slice(0, ENRICH.maxWikiExtractChars);
  const end = head.lastIndexOf('.');

  return end > 0 ? head.slice(0, end + 1) : head;
}

// A song article: same title, no qualifier or a "song"/"single" one (never "album"), and it
// names the artist. A cover may land on the original's article — that article is still the song's.
function isSongArticle(page: WikiPage, wanted: { artist: string; title: string }): boolean {
  const { base, qualifier } = splitTitle(page.title);
  const sameTitle = normalizeForCompare(base) === baseTitle(wanted.title);
  // An unqualified page named after the artist is the artist's page ("Bad Company" the band).
  const isArtistPage = qualifier === '' && mentionsArtist(base, wanted.artist);
  const songQualifier = SONG_QUALIFIER.test(qualifier) || (qualifier === '' && !isArtistPage);
  const namesArtist = mentionsArtist(`${qualifier} ${page.extract}`, wanted.artist);

  return !page.isDisambiguation && sameTitle && songQualifier && namesArtist;
}

export function songWikiQuery(artist: string, title: string): string {
  const cleanTitle = title.replace(/[([][^)\]]*[)\]]/g, ' ').trim();

  return `${cleanTitle} ${artist} song`.replace(/\s+/g, ' ');
}

export function pickWikiArticle(
  wanted: { artist: string; title: string },
  pages: WikiPage[],
): WikiData | null {
  const page = pages.find((candidate) => isSongArticle(candidate, wanted));
  if (!page) {
    return null;
  }
  const article = { pageTitle: page.title, url: page.url, extract: trimExtract(page.extract) };

  return article;
}
