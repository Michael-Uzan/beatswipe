import { describe, expect, it } from 'vitest';

import { quizTrack } from './checks/checks.fixtures';
import { labelTracks } from './labelTracks';

describe('labelTracks', () => {
  it('two songs with the same title get their artist added, so options never look alike', () => {
    const tracks = labelTracks([
      quizTrack(1, { title: 'Hallelujah', label: '"Hallelujah"', artist: 'Jeff Buckley' }),
      quizTrack(2, { title: 'Hallelujah', label: '"Hallelujah"', artist: 'Leonard Cohen feat. X' }),
      quizTrack(3, { title: 'Zombie', label: '"Zombie"', artist: 'The Cranberries' }),
    ]);

    expect(tracks.map((track) => track.label)).toEqual([
      '"Hallelujah" (Jeff Buckley)',
      '"Hallelujah" (Leonard Cohen feat. X)',
      '"Zombie"',
    ]);
  });
});
