import { describe, expect, it } from 'vitest';

import { BRIDGE, PARIS, PLACES_FIXTURE, TRACK } from '../../places/places.fixtures';
import { renderPlacesReview } from './renderPlacesReview';

describe('renderPlacesReview', () => {
  it('shows every group in its own table with all lengths, flags and sources', () => {
    const track = { ...TRACK, review: { lengthsFound: [400, 440], flags: ['differ | check'] } };
    const page = renderPlacesReview({ ...PLACES_FIXTURE, landmarks: [track] });

    expect(page).toContain('## cities');
    expect(page).toContain(
      '| Paris | France | europe | yes | 48.8566, 2.3522 | [1](https://example.org/paris) | approved |',
    );
    expect(page).toContain('## sports');
    expect(page).toContain(
      '| a running track |  | 400 m | 400 m, 440 m | [1](https://example.org/runningTrack) | differ \\| check | approved |',
    );
    expect(page).not.toContain('## bridges');
  });

  it('shows the country of a landmark for checking', () => {
    const page = renderPlacesReview({ cities: [], landmarks: [BRIDGE], roads: [] });

    expect(page).toContain('| name | country | length |');
    expect(page).toContain('| the Golden Gate Bridge | USA | 2737 m |');
  });

  it('puts road length next to the straight line so a detour stands out', () => {
    const page = renderPlacesReview(PLACES_FIXTURE);

    expect(page).toContain('| name | road length | straight line |');
    expect(page).toContain('| Paris to Brussels | 312.0 km | 264.0 km |');
  });

  it('keeps a table intact when a name has a pipe', () => {
    const page = renderPlacesReview({
      cities: [{ ...PARIS, name: 'Pa|ris' }],
      landmarks: [],
      roads: [],
    });

    expect(page).toContain('| Pa\\|ris |');
  });

  it('renders just the header while the lists are empty', () => {
    const page = renderPlacesReview({ cities: [], landmarks: [], roads: [] });

    expect(page).toContain('# Places library');
    expect(page).not.toContain('## ');
    expect(page).not.toContain('|');
  });
});
