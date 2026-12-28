import { REISSUE_TAGS, RERECORD_TAGS } from '../config/templates.config';

const BRACKETED = /[([]([^)\]]*)[)\]]/g;
const AFTER_DASH = / - (.*)$/;

function escaped(tag: string): string {
  return tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function patternOf(tags: string[]): RegExp {
  return new RegExp(`(?<![\\w-])(${tags.map(escaped).join('|')})(?![\\w-])`, 'i');
}

const REISSUE_PATTERN = patternOf(REISSUE_TAGS);
const RERECORD_PATTERN = patternOf(RERECORD_TAGS);

function tagZones(text: string): string[] {
  const bracketed = [...text.matchAll(BRACKETED)].map((match) => match[1] ?? '');
  const dashed = AFTER_DASH.exec(text)?.[1];

  return dashed ? [...bracketed, dashed] : bracketed;
}

// A tag word inside the song's own name ("Live Your Life") is not a reissue: zones only.
function tagged(pattern: RegExp, title: string, album: string): boolean {
  return [title, album].some((text) => tagZones(text).some((zone) => pattern.test(zone)));
}

export function isReissueTagged(title: string, album: string): boolean {
  return tagged(REISSUE_PATTERN, title, album);
}

export function isReRecording(title: string, album: string): boolean {
  return tagged(RERECORD_PATTERN, title, album);
}
