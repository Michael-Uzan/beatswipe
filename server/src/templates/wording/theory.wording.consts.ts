import type { WordingTable } from '../../types/templates.types';

export const THEORY_WORDING: WordingTable = {
  minorMajor: {
    swipe: {
      prompts: ['{Track} is in a {mode} key.', '{Track} is written in {mode}.'],
      explanation: '{Track} is in {A.key}.',
    },
  },
  whichKey: {
    single: {
      prompts: ['Which key is {track} in?', '{Track} lives in which key?'],
      explanation: '{Track} is in {answer}.',
    },
  },
  runTempo: {
    swipe: {
      prompts: [
        "You could run to {track} — it's faster than {above} BPM.",
        '{Track} is a proper running song: over {above} BPM.',
      ],
      explanation: '{Track} runs at {bpm} BPM.',
    },
  },
  cprTempo: {
    swipe: {
      prompts: [
        'You could do CPR to {track} — it sits between {min} and {max} BPM.',
        '{Track} has the right beat for CPR chest pushes ({min}–{max} a minute).',
      ],
      explanation: '{Track} runs at {bpm} BPM; CPR needs {min}–{max} pushes a minute.',
    },
  },
  houseTempo: {
    swipe: {
      prompts: [
        '{Track} has a house-music tempo ({min}–{max} BPM).',
        '{Track} moves at house-music speed, {min} to {max} BPM.',
      ],
      explanation: '{Track} runs at {bpm} BPM; house music sits at {min}–{max}.',
    },
  },
  djMix: {
    swipe: {
      prompts: [
        'A DJ could mix {trackA} into {trackB} smoothly.',
        '{TrackA} into {trackB}: a smooth DJ blend.',
      ],
      explanation:
        '{TrackA}: {A.bpm} BPM in {A.key} ({A.camelot}). {TrackB}: {B.bpm} BPM in {B.key} ({B.camelot}). Smooth blend: tempos within {smoothPct}% and keys next to each other on the Camelot wheel.',
    },
  },
  dancefloorStops: {
    swipe: {
      prompts: [
        'If a DJ mixed {trackA} straight into {trackB}, the dancefloor would stop dancing.',
        '{TrackA} into {trackB} would kill the dancefloor — the tempo jump is too big.',
      ],
      explanation: '{TrackA} is {A.bpm} BPM, {trackB} is {B.bpm} BPM.',
    },
  },
  sharedKey: {
    swipe: {
      prompts: ['{TrackA} and {trackB} are in the same key.', '{TrackA} and {trackB} share a key.'],
      explanation: '{TrackA} is in {A.key}, {trackB} in {B.key}.',
    },
    multi: {
      prompts: ['Which two songs are in the same key?', 'Pick the songs that share a key.'],
      explanation: '{Answer}. Keys: {all.key}.',
    },
  },
  relativeKeys: {
    swipe: {
      prompts: [
        '{TrackA} and {trackB} are secret relatives — their keys use the same notes.',
        '{TrackA} and {trackB} are in relative keys: same notes, different home note.',
      ],
      explanation:
        '{TrackA} is in {A.key}, {trackB} in {B.key}. Every major key has a relative minor with the same notes.',
    },
  },
  tuningNote: {
    swipe: {
      prompts: [
        '{Track} is in {note} — the note orchestras tune to ({hz} Hz).',
        "{Track}'s home note is {note}, the {hz} Hz tuning note.",
      ],
      explanation:
        '{Track} is in {A.key}. Orchestras tune to {note} ({hz} Hz) so every instrument plays in tune together.',
    },
  },
};
