import type { WantedTrack } from '../types/match.types';
import { collapseWhitespace } from '../utils/text.utils';

function unquote(text: string): string {
  return collapseWhitespace(text.replace(/"/g, ''));
}

export function strictQuery(wanted: WantedTrack): string {
  return `artist:"${unquote(wanted.artist)}" track:"${unquote(wanted.title)}"`;
}

export function looseQuery(wanted: WantedTrack): string {
  return collapseWhitespace(`${wanted.artist} ${wanted.title}`);
}
