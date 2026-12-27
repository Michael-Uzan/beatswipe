import { CARD_FORMAT } from '@beatswipe/shared';

import type { CardAnswer, Finding, QuizTrack } from '../../types/templates.types';
import { formatDuration } from '../../utils/duration.utils';
import { camelotOf, formatKey } from '../../utils/musicKey.utils';
import { formatNumber } from '../../utils/number.utils';
import { chorusWords } from '../checks/chorus.utils';
import { trackLabel } from '../checks/checks.utils';

const TRACK_LETTERS = ['A', 'B', 'C', 'D'] as const;
const LIST_JOIN = ' · ';

// Real values of one track, so explanations state facts whatever the card claimed.
function trackFacts(track: QuizTrack): Record<string, string | null> {
  const facts: Record<string, string | null> = {
    label: trackLabel(track),
    album: track.album === '' ? null : track.album,
    length: formatDuration(track.durationSec),
    rank: track.rank > 0 ? formatNumber(track.rank) : null,
    year: track.year === null ? null : String(track.year),
    bpm: track.bpm === null ? null : String(track.bpm),
    key: track.key === null ? null : formatKey(track.key),
    camelot: track.key === null ? null : camelotOf(track.key),
    writers: track.writers === null ? null : String(track.writers.length),
    writerNames: track.writers === null ? null : track.writers.join(', '),
    basedOn: track.basedOn?.[0] ?? null,
    chorusWords: track.chorus === null ? null : String(new Set(chorusWords(track.chorus)).size),
  };

  return facts;
}

function perTrackSlots(tracks: QuizTrack[]): Record<string, string> {
  const slots: Record<string, string> = {};
  tracks.slice(0, TRACK_LETTERS.length).forEach((track, index) => {
    for (const [field, value] of Object.entries(trackFacts(track))) {
      if (value !== null) {
        slots[`${TRACK_LETTERS[index] ?? ''}.${field}`] = value;
      }
    }
  });

  return slots;
}

// "Track 1: 1965 · Track 3: 1980" for every track of the card that has the field.
function listSlots(tracks: QuizTrack[]): Record<string, string> {
  const first = tracks[0];
  if (!first) {
    return {};
  }
  const fields = Object.keys(trackFacts(first));
  const slots: Record<string, string> = {};
  for (const field of fields) {
    const items = tracks.flatMap((track) => {
      const value = trackFacts(track)[field];

      return value === null || value === undefined ? [] : [`${trackLabel(track)}: ${value}`];
    });
    if (items.length > 0) {
      slots[`all.${field}`] = items.join(LIST_JOIN);
    }
  }

  return slots;
}

function answerSlots(answer: CardAnswer): Record<string, string> {
  if (answer.format === CARD_FORMAT.swipe) {
    const verdict = answer.truth ? 'true' : 'false';

    return { answer: verdict, verdict };
  }
  const correctIds = answer.format === CARD_FORMAT.single ? [answer.correctId] : answer.correctIds;
  const labels = answer.options
    .filter((option) => correctIds.includes(option.id))
    .map((option) => option.label);

  return { answer: labels.join(' and ') };
}

// "measure" → also "Measure", for slots that open a sentence.
function withCapitals(slots: Record<string, string>): Record<string, string> {
  const capitals = Object.entries(slots)
    .filter(([name]) => /^[a-z]/.test(name))
    .map(([name, value]): [string, string] => [
      name.charAt(0).toUpperCase() + name.slice(1),
      value.charAt(0).toUpperCase() + value.slice(1),
    ]);

  return { ...slots, ...Object.fromEntries(capitals) };
}

export function cardSlots(finding: Finding, tracks: QuizTrack[]): Record<string, string> {
  const byNumber = new Map(tracks.map((track) => [track.number, track]));
  const own = finding.trackNumbers.flatMap((number) => byNumber.get(number) ?? []);
  const slots = {
    ...perTrackSlots(own),
    ...listSlots(own),
    ...answerSlots(finding.answer),
    ...finding.slots,
  };

  return withCapitals(slots);
}
