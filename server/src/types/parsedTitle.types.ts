import type { ParseRule } from '@beatswipe/shared';

import type { YoutubeVideo } from './youtube.types';

export interface ArtistTitle {
  artist: string;
  title: string;
}

export interface SplitResult extends ArtistTitle {
  rule: ParseRule;
}

export interface ParsedTitle extends SplitResult {
  releaseYear: number | null;
}

export type TitleSource = Pick<YoutubeVideo, 'title' | 'channelTitle' | 'description'>;
