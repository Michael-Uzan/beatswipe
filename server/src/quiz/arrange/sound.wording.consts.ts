// Sound turned around. Every line names its music and shows the sum behind it.
export const SOUND_WORDING = {
  tower: {
    tempo:
      'Play {label} ({bpm} BPM) from the top of {place} and dancers on the ground are about {beats} behind. Why: {metres} m ÷ {speed} m/s = {seconds}, and {s} × {bpm} ÷ 60 ≈ {beats}.',
    end: 'When {label} ends at the top of {place}, people on the ground keep dancing for {more}. Why: the last note needs {metres} m ÷ {speed} m/s to get down.',
  },
  stadium: {
    tempo:
      'Play {label} ({bpm} BPM) on stage at {place} and fans at the far end are about {beats} behind. Why: {metres} m ÷ {speed} m/s = {seconds}, and {s} × {bpm} ÷ 60 ≈ {beats}.',
    end: 'When {label} ends on stage at {place}, fans at the far end hear it for {more}. Why: the last note needs {metres} m ÷ {speed} m/s to cross the pitch.',
  },
  moon: 'If space had air, this playlist would play about {count} times before its first note, played on the Moon, reached Earth. Why: {km} km ÷ {speed} m/s ≈ {days} days, and the playlist runs {time}.',
  iss: 'If space had air, {label} would play about {count} times before its first note, played on the International Space Station, reached the ground. Why: {km} km ÷ {speed} m/s ≈ {minutes} minutes, and the song runs {time}.',
} as const;

export const SECONDS_WORDING = {
  one: '1 second',
  many: '{count} seconds',
  oneMore: '1 more second',
  manyMore: '{count} more seconds',
} as const;

export const BEAT_WORDING = {
  // A quarter, two quarters and three quarters of one.
  underOne: ['a quarter of a beat', 'half a beat', 'three quarters of a beat'],
  one: '1 beat',
  many: '{count} beats',
  half: '½',
} as const;
