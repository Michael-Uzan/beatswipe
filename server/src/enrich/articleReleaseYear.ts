const MONTH =
  '(?:January|February|March|April|May|June|July|August|September|October|November|December)';
const DATE = `(?:(?:early|mid|late)[- ])?(?:\\d{1,2} )?(?:${MONTH} )?(?:\\d{1,2}, )?`;
const RELEASED = new RegExp(
  `\\b(?:released|issued|serviced)\\b[^.\\n]*?\\b(?:on|in) ${DATE}((?:19|20)\\d{2})\\b[^.\\n]*`,
  'i',
);
const LATER_SINGLE =
  /\b(?:second|third|fourth|fifth|sixth|seventh|eighth|ninth|final|last)(?: \w+){0,2} single\b/i;

// Only the first release sentence counts. A later single says nothing: its album came first.
export function articleReleaseYear(article: string): number | null {
  const release = RELEASED.exec(article);
  if (!release || LATER_SINGLE.test(release[0])) {
    return null;
  }

  return Number(release[1]);
}
