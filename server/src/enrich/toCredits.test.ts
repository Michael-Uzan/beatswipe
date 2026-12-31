import { describe, expect, it } from 'vitest';

import { mbRecordingSchema } from '../sources/musicbrainz/musicbrainz.schemas';
import { cashRecordingBody, daftRecordingBody } from '../sources/musicbrainz/musicbrainz.fixtures';
import type { MbRecordingRef } from '../types/musicbrainz.types';
import { pickRecording, toCredits } from './toCredits';

function ref(id: string, lengthMs: number | null): MbRecordingRef {
  return { id, title: 'Song', lengthMs, firstReleaseDate: '2001-02-26' };
}

const daftRef = ref('f1a6a40f-78f5-4918-968d-f64363bae94c', 224293);

describe('toCredits', () => {
  it('lists writers from the work and producers from the recording', () => {
    const credits = toCredits(mbRecordingSchema.parse(daftRecordingBody), daftRef);

    expect(credits).toEqual({
      recordingId: 'f1a6a40f-78f5-4918-968d-f64363bae94c',
      firstReleaseDate: '2001-02-26',
      writers: ['Thomas Bangalter', 'Edwin Birdsong', 'Guy‐Manuel de Homem‐Christo'],
      producers: ['Thomas Bangalter', 'Daft Punk', 'Guy‐Manuel de Homem‐Christo'],
      isCover: false,
      basedOn: ['Cola Bottle Baby'],
    });
  });

  it('lists only songs this one is based on, not later songs that sample it', () => {
    const credits = toCredits(mbRecordingSchema.parse(daftRecordingBody), daftRef);

    expect(credits.basedOn).not.toContain('Stronger');
  });

  // Real case: Zombie lists engineer Julie Gardner as producer with the "assistant" attribute.
  it('leaves assistant producers out so a producer card never names an engineer', () => {
    const recording = mbRecordingSchema.parse(daftRecordingBody);
    const [producer] = recording.relations.filter((rel) => rel.type === 'producer');
    const assistant = {
      ...producer,
      type: 'producer',
      attributes: ['assistant'],
      artist: { name: 'Julie Gardner' },
    };
    const withAssistant = { ...recording, relations: [...recording.relations, assistant] };
    const credits = toCredits(withAssistant, daftRef);

    expect(credits.producers).not.toContain('Julie Gardner');
    expect(credits.producers).toContain('Daft Punk');
  });

  it('marks a cover recording', () => {
    const credits = toCredits(mbRecordingSchema.parse(cashRecordingBody), ref('c', 218533));

    expect(credits.isCover).toBe(true);
    expect(credits.producers).toEqual(['John Carter Cash', 'Rick Rubin']);
  });

  it('dedupes a writer credited as composer and lyricist', () => {
    const credits = toCredits(mbRecordingSchema.parse(cashRecordingBody), ref('c', 218533));

    expect(credits.writers).toEqual(['Trent Reznor', 'Nine Inch Nails']);
  });
});

describe('pickRecording', () => {
  it('picks the recording closest in length', () => {
    const refs = [ref('live', 260_000), ref('studio', 217_000), ref('none', null)];

    expect(pickRecording(refs, 216)?.id).toBe('studio');
  });

  // Real case: Pride and Joy has a second entry that only knows a 1992 box set.
  it('takes the earliest date of all recordings with the isrc', () => {
    const boxSet = { ...ref('box', 216_000), firstReleaseDate: '1992' };
    const album = { ...ref('album', 220_000), firstReleaseDate: '1983-06-13' };
    const undated = { ...ref('undated', 230_000), firstReleaseDate: null };

    expect(pickRecording([boxSet, album, undated], 216)).toMatchObject({
      id: 'box',
      firstReleaseDate: '1983-06-13',
    });
  });

  it('ranks a recording without a length last', () => {
    expect(pickRecording([ref('none', null), ref('long', 400_000)], 216)?.id).toBe('long');
  });

  it('null for no recordings', () => {
    expect(pickRecording([], 216)).toBeNull();
  });
});
