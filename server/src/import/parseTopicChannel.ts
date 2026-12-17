import { TOPIC_SUFFIX_PATTERN } from '../consts/titleNoise.consts';
import type { ArtistTitle } from '../types/parsedTitle.types';

// "Artist - Topic" channels are YouTube's auto-generated artist channels: the title is the song.
export function parseTopicChannel(title: string, channel: string): ArtistTitle | null {
  if (!TOPIC_SUFFIX_PATTERN.test(channel)) {
    return null;
  }
  const artist = channel.replace(TOPIC_SUFFIX_PATTERN, '').trim();

  return { artist, title };
}
