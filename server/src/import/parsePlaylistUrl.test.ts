import { describe, expect, it } from 'vitest';

import { parsePlaylistUrl } from './parsePlaylistUrl';

describe('parsePlaylistUrl', () => {
  it('reads list from a playlist url', () => {
    expect(parsePlaylistUrl('https://www.youtube.com/playlist?list=PLabc')).toBe('PLabc');
  });

  it('reads list from a YouTube Music url', () => {
    expect(parsePlaylistUrl('https://music.youtube.com/playlist?list=OLAK5uy_x')).toBe('OLAK5uy_x');
  });

  it('reads list from a watch url that is inside a playlist', () => {
    expect(parsePlaylistUrl('https://www.youtube.com/watch?v=abc&list=PLabc&index=2')).toBe(
      'PLabc',
    );
  });

  it('reads list from a short youtu.be link', () => {
    expect(parsePlaylistUrl('https://youtu.be/abc?list=PLabc')).toBe('PLabc');
  });

  it('trims pasted whitespace', () => {
    expect(parsePlaylistUrl('  https://youtube.com/playlist?list=PLabc \n')).toBe('PLabc');
  });

  it('rejects a single video with no list', () => {
    expect(parsePlaylistUrl('https://www.youtube.com/watch?v=abc')).toBeNull();
  });

  it('rejects Watch Later and Liked, which are always private', () => {
    expect(parsePlaylistUrl('https://www.youtube.com/playlist?list=WL')).toBeNull();
    expect(parsePlaylistUrl('https://www.youtube.com/playlist?list=LL')).toBeNull();
  });

  it('rejects auto-generated mixes the API cannot read', () => {
    expect(parsePlaylistUrl('https://www.youtube.com/watch?v=abc&list=RDabc')).toBeNull();
  });

  it('rejects a non-YouTube host carrying a list param', () => {
    expect(parsePlaylistUrl('https://evil.example/playlist?list=PLabc')).toBeNull();
  });

  it('rejects a lookalike host that only ends in youtube.com', () => {
    expect(parsePlaylistUrl('https://notyoutube.com/playlist?list=PLabc')).toBeNull();
  });

  it('rejects a non-http scheme', () => {
    expect(parsePlaylistUrl('javascript://youtube.com/playlist?list=PLabc')).toBeNull();
  });

  it('rejects plain text', () => {
    expect(parsePlaylistUrl('my favourite songs')).toBeNull();
  });

  it('accepts a link pasted without https://', () => {
    expect(parsePlaylistUrl('youtube.com/playlist?list=PLabc')).toBe('PLabc');
    expect(parsePlaylistUrl('www.youtube.com/playlist?list=PLabc')).toBe('PLabc');
  });

  it('accepts YouTube Music curated playlists, which look like mixes but are readable', () => {
    const url =
      'https://music.youtube.com/playlist?list=RDCLAK5uy_ljyDz8FJv4xec1TEdCPzYAHasU-OgXTeU&playnext=1';

    expect(parsePlaylistUrl(url)).toBe('RDCLAK5uy_ljyDz8FJv4xec1TEdCPzYAHasU-OgXTeU');
  });

  it('rejects YouTube Music Liked, which is always private', () => {
    expect(parsePlaylistUrl('https://music.youtube.com/playlist?list=LM')).toBeNull();
  });
});
