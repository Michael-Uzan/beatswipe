import type { WordingTable } from '../../types/templates.types';

export const THEORY_WORDING: WordingTable = {
  minorMajor: {
    swipe: {
      prompts: ['{Track} is in a {mode} key.', '{Track} is written in {mode}.'],
      explanation: '{Track} is in {A.key}.',
    },
    multi: {
      prompts: [
        'Which of these are in a {mode} key? Pick all that fit.',
        'Which songs are written in {mode}? Pick all that fit.',
      ],
      explanation: '{Answer}. Keys: {all.key}.',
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
    multi: {
      prompts: [
        'Which of these are fast enough to run to, over {above} BPM? Pick all that fit.',
        'Building a running mix over {above} BPM: which songs make it? Pick all that fit.',
      ],
      explanation: '{Answer}. Tempos in BPM: {all.bpm}.',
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
      prompts: ["{Track}'s home note is {note}.", 'The home note of {track} is {note}.'],
      explanation: 'The home note of {track} is {homeNote}{noteTail}.',
    },
  },
};
