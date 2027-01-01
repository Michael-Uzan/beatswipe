# Guess the Song Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan
> task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Up to 2 cards per quiz play 1 second of a playlist song; the player types its title in 3 tries.

**Architecture:** `generateQuiz` prepares guess songs first (saved clips and facts from Mongo, or a fresh Deezer preview
decoded and cut in Node). `buildQuiz` stays pure: it gets the prepared songs, keeps every other card from naming them,
and slots the guess cards in. A new guess route and a clip route run the three tries.

**Tech Stack:** TypeScript (strict, ESM), Express 5, MongoDB, Zod 4, Vitest. One new server dependency:
`mpg123-decoder` ^1.0.3 (MIT).

**Spec:** `docs/superpowers/specs/2026-12-31-guess-the-song-design.md`

## Global Constraints

- Branch `feat/guess-the-song`. Implementers make no git writes; the reviewer (Opus) stages by name. Nothing is
  committed or pushed before Michael says so. This replaces the usual commit step in every task.
- Max 150 lines per source file, 300 per test. Braces always, blank line before every `return`, no inline logic in
  returned objects, `function` declarations, no single-letter names, sparse comments (non-obvious why only).
- `.utils.ts` files hold functions only. Numbers in `config/guess.config.ts`, fixed sets in `consts/guess.consts.ts`,
  types in `types/guess.types.ts`.
- Tests are offline and use fakes. No real song audio or lyrics in git; audio fixtures are generated tones.
- Never saved or logged: the preview, its link, or a title in an error message.
- TDD: failing test first, run it, record RED.
- After each task, in parallel: `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm knip`, `pnpm format:check`. Add
  `pnpm test:int` for tasks 5, 8 and 9. Never repo-wide `pnpm format`. An export only a later task uses may fail knip
  until that task; report it, don't delete it.

## Review Focus

- Title with a bracketed part, like "Everything I Do (I Do It for You)": typing the short or the full title is right (Task 2).
- MusicBrainz down on a song's first use: the card still works, and the facts are fetched next time without cutting
  the clips again (Task 5).
- A song's Wikipedia text that names the guess song by the same artist: that did-you-know is dropped (Task 7).
- A playlist where setting songs aside leaves too few cards: fewer guess cards, never a shorter quiz than today (Task 7).
- Double-sent guess: only one try is used when both requests land together (Task 9).

---

### Task 1: Shared contract, config and types

**Files:**

- Modify: `shared/src/consts/{quiz,apiError}.consts.ts`, `shared/src/schemas/quiz.schemas.ts`,
  `shared/src/types/quiz.types.ts`, `shared/src/index.ts` if it lists exports
- Create: `server/src/config/guess.config.ts`, `server/src/consts/guess.consts.ts`, `server/src/types/guess.types.ts`
- Modify: `server/src/types/templates.types.ts`, `server/src/templates/render/renderCard.ts`,
  `server/src/quiz/{gradeAnswer,quiz.fixtures}.ts`, `server/evals/cards/formatQuiz.ts`,
  `server/src/consts/{apiError,http}.consts.ts`
- Test: `shared/src/schemas/quiz.schemas.test.ts`, `server/src/quiz/gradeAnswer.test.ts`

**Interfaces produced:**

```ts
// shared
CARD_FORMAT.guess = 'guess';
GUESS_STATUS = { tryAgain: 'tryAgain', done: 'done' } as const;
API_ERROR_CODE.clipLocked = 'CLIP_LOCKED'; // 403
API_ERROR_CODE.clipNotFound = 'CLIP_NOT_FOUND'; // 404
API_ERROR_CODE.tryConflict = 'TRY_CONFLICT'; // 409
type GuessClue = { triesLeft: number; blanks: string; clip: 1 | 2 };
type Impact = { text: string; sourceUrl: string | null };
type SongReveal = {
  title: string; artist: string; year: number | null; album: string | null; imageUrl: string | null;
  chorus: string[] | null; impact: Impact | null; solvedOnTry: number | null; // null = failed
};
type GuessRequest = { cardId: string; guess: string | null }; // guess trimmed, 1-200 chars
type GuessResponse = { status: 'tryAgain'; clue: GuessClue } | { status: 'done'; reveal: Reveal };
// QuizCard gains `guess: GuessClue | null`; Reveal gains `song: SongReveal | null`.
// The song's story sentence travels in the existing Reveal.didYouKnow.

// server/src/types/guess.types.ts
type SongFacts = Omit<SongReveal, 'solvedOnTry'>;
interface GuessAnswer {
  format: typeof CARD_FORMAT.guess; isrc: string; title: string; accepted: string[]; otherTitles: string[];
}
// templates.types.ts: Finding.answer stays CardAnswer.
type StoredAnswer = CardAnswer | GuessAnswer; // StoredCard.answer
// StoredCard.reveal gets `song: SongFacts | null` in place of Reveal['song'].
```

```ts
export const GUESS = {
  tries: 3,
  lettersFromTry: 3,
  secondClipFromTry: 3,
  songsPerQuiz: { full: 2, small: 1, fullFromTracks: 12 },
  maxSongsTried: 4,
  minTitleLetters: 3,
  firstLetterOnlyUpTo: 3,
  typos: { noneUpTo: 3, oneUpTo: 7, max: 2 },
  clip: { seconds: 1, floorDb: -35, withinMedianDb: 6, minGapSec: 8, fadeMs: 10 },
  preview: { hostSuffix: '.dzcdn.net', timeoutMs: 5000, maxBytes: 2_000_000 },
  minCovers: 5,
  minViews: 10_000_000,
  recordVersion: 1,
} as const;
```

- [ ] **Step 1: Failing tests.** Schema: a guess card with `options: null` and a clue passes; it fails with options, and
      fails with `guess: null`; a swipe card with a clue fails. `GuessRequest` accepts `null` and rejects `''`.
      `gradeAnswer` on a guess card throws `WRONG_ANSWER_TYPE` for a boolean, a string and an array.
- [ ] **Step 2:** Run `pnpm test`, expect these to fail.
- [ ] **Step 3: Implement.** `renderCard` sends `guess: null` and `song: null`. `formatQuiz` prints a guess card's title
      as its answer. Leave `tracks` in the generate response for task 8.
- [ ] **Step 4:** Run all checks, expect PASS.

---

### Task 2: Titles, blanks and checking a guess

**Files:**

- Create: `server/src/guess/{guessTitle,blanks,checkGuess,mentionsSong}.utils.ts`, each with a test

**Interfaces produced:**

```ts
displayTitle(title: string): string;
acceptedTitles(title: string): string[]; // display title, then the full one if different
isGuessable(title: string): boolean;
blanksOf(title: string, withLetters: boolean): string;
isCorrectGuess(guess: string, accepted: string[], otherTitles: string[]): boolean;
mentionsSong(text: string, title: string): boolean;
```

- [ ] **Step 1: Failing tests**

```ts
expect(displayTitle('Umbrella (Radio Edit)')).toBe('Umbrella');
expect(displayTitle('Hurt - Remastered 2011')).toBe('Hurt');
expect(displayTitle('Crazy In Love (feat. JAY-Z)')).toBe('Crazy In Love');
expect(displayTitle("(I Can't Get No) Satisfaction")).toBe("(I Can't Get No) Satisfaction");
expect(displayTitle('"Heroes"')).toBe('Heroes');

expect(blanksOf('Zombie', false)).toBe('______');
expect(blanksOf('Zombie', true)).toBe('z____e');
expect(blanksOf('In the End', false)).toBe('__ ___ ___');
expect(blanksOf('In the End', true)).toBe('i_ t__ e__');
expect(blanksOf("Don't Cha", true)).toBe("d__'t c__");
expect(blanksOf('1979', true)).toBe('1__9');

expect(isGuessable('Up')).toBe(false);
expect(isGuessable('שיר')).toBe(false);
expect(isGuessable('1979')).toBe(true);
```

  `isCorrectGuess`, each a separate test:

| Guess | Title | Other titles | Result |
|---|---|---|---|
| `zombe`, `zmobie` | Zombie | | right |
| `zmbe` | Zombie | | wrong |
| `IN THE END!`, `intheend` | In the End | | right |
| `beyonce` | Beyoncé | | right |
| `you and me` | You & Me | | right |
| `run` | Sun | | wrong |
| `lovers` | Lover | Lovers | wrong |
| `everything i do` and `everything i do i do it for you` | Everything I Do (I Do It for You) | | right |
| `!!!` | Zombie | | wrong |

  `mentionsSong`: true for `"Angel"` and `“Angel”` with title Angel; false for "an angel sings"; true for unquoted
  "played In the End live" with title In the End (2+ words match without quotes); false for "in the ending".
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3: Implement.** Brackets at the start of a title stay; later ones go. Compare with "&" turned into " and ",
      then `normalizeForCompare`, then spaces removed. Typo limit uses that length. Distance is optimal string
      alignment (swapped neighbours cost 1). An exact accepted title wins; then an exact other title is wrong; then typos.
- [ ] **Step 4:** Run all checks, expect PASS.

---

### Task 3: Cut clips from a preview

**Files:**

- Create: `server/src/guess/audio/{decodeMp3,downloadPreview,cutClips}.ts`,
  `server/src/guess/audio/{loudness,wav}.utils.ts`, tests, and `server/src/guess/audio/tone.fixture.mp3`
- Modify: `server/package.json`, `pnpm-lock.yaml`

**Interfaces produced:**

```ts
interface DecodedAudio { samples: Float32Array; sampleRate: number } // mono
decodeMp3(bytes: Uint8Array): Promise<DecodedAudio>;
downloadPreview(url: string, fetchFn: typeof fetch): Promise<Uint8Array>;
secondsDb(audio: DecodedAudio): number[];
pickClipSeconds(db: number[], rng: Rng): [number, number] | null;
toWav(samples: Float32Array, sampleRate: number): Uint8Array; // 16-bit mono, faded
cutClips(audio: DecodedAudio, rng: Rng): { startSec: number; wav: Uint8Array }[] | null; // exactly 2
```

- [ ] **Step 1: Failing tests**
  - `secondsDb`: silence is below -80; a full-scale sine is about -3 (within 0.1). A trailing part-second is ignored.
  - `pickClipSeconds`: 30 equal seconds give two at least 8 apart, never index 0 or 29, for 100 seeds. All -50 gives
    null. One loud second among silence gives null. A quiet stretch at -30 when the median is -10 is never picked.
  - `toWav`: 1 second at 44100 is 88,244 bytes, starts `RIFF`, first and last samples are 0, and clipping stays in range.
  - `downloadPreview`: rejects `http:`, `https://evil.com/a.mp3`, `https://dzcdn.net.evil.com/a.mp3`, a non-200 status and
    a body over 2,000,000 bytes. It passes `redirect: 'error'` and a signal. Errors never contain the url.
  - `decodeMp3` on the tone fixture (3 seconds, 440 Hz) gives 44100 Hz and 3 seconds, within 0.1.
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3: Implement.** Add the dependency with `pnpm --filter server add mpg123-decoder`. Make the fixture with
      `ffmpeg -f lavfi -i sine=frequency=440:duration=3 -ar 44100 -ac 1 -b:a 32k tone.fixture.mp3`. Stereo becomes mono by
      averaging. Free the decoder even when decoding throws. Count bytes while reading, not only the length header.
- [ ] **Step 4:** Run all checks, expect PASS.

---

### Task 4: New facts from Deezer, MusicBrainz and YouTube

**Files:**

- Modify: `server/src/sources/deezer/{createDeezerClient,deezer.schemas,withDeezerCache,FakeDeezerClient}.ts`,
  `server/src/types/deezer.types.ts`
- Modify: `server/src/sources/musicbrainz/{createMusicbrainzClient,musicbrainz.schemas,FakeMusicbrainzClient}.ts`,
  `server/src/types/musicbrainz.types.ts`
- Modify: `server/src/sources/youtube/{createYoutubeClient,youtube.schemas}.ts`, `server/src/types/youtube.types.ts`,
  `shared/src/schemas/playlist.schemas.ts`, `server/src/import/importPlaylist.ts`
- Test: the matching test files

**Interfaces produced:**

```ts
interface DeezerMedia {
  previewUrl: string | null; albumTitle: string; albumArtist: string; albumType: string; // 'album' | 'single' | …
  coverUrl: string | null; artistImageUrl: string | null;
}
DeezerClient.getMedia(deezerId: number): Promise<DeezerMedia>;
MusicbrainzClient.firstAlbum(recordingId: string, artist: string): Promise<string | null>;
MusicbrainzClient.coverCount(recordingId: string): Promise<number | null>;
// ImportedVideo gains `viewCount: number | null`
```

- [ ] **Step 1: Failing tests**
  - `getMedia` calls `/track/{id}` then `/album/{albumId}`, reads `cover_big` and `picture_big`; an empty preview string
    is null. `withDeezerCache` passes `getMedia` straight through: two calls reach the client twice (links expire).
  - `firstAlbum` calls `/release?recording={id}&inc=release-groups+artist-credits&limit=100&fmt=json`. It returns the
    earliest dated release group of type Album, with no secondary types, credited to the artist. Null when there is
    none, and null when `release-count` is over 100 (the earliest may be missing).
  - `coverCount` finds the work through `getRecording`, then counts `performance` relations carrying the `cover`
    attribute in `/work/{id}?inc=recording-rels&fmt=json`. No work gives null; a work with no covers gives 0.
  - YouTube `videos` asks for `snippet,contentDetails,statistics`; `"12000000"` becomes 12000000; hidden views are null.
    A cached or stored playlist without the field still loads, as null.
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3: Implement.** Compare artists with `normalizeForCompare`. Keep the existing throttles.
- [ ] **Step 4:** Run all checks plus `pnpm eval:free` (recordings have no statistics), expect PASS.

---

### Task 5: Saved guess songs

**Files:**

- Create: `server/src/db/{createGuessSongStore,FakeGuessSongStore}.ts`, `server/src/db/guessSongStore.int.test.ts`,
  `server/src/guess/{prepareGuessSong,fakeGuessDeps}.ts`, `server/src/guess/prepareGuessSong.test.ts`
- Modify: `server/src/consts/db.consts.ts` (`guessSongs`), `server/src/types/guess.types.ts`

**Interfaces**

- Consumes: `cutClips`, `getMedia`, `firstAlbum`, `coverCount`.
- Produces:

```ts
interface GuessSongRecord {
  isrc: string; version: number; clips: { startSec: number; wav: Uint8Array }[];
  album: string | null; imageUrl: string | null; coverCount: number | null;
  factsDone: boolean; // false = MusicBrainz failed, ask again next time
  savedAt: Date;
}
interface GuessSongStore {
  find(isrc: string): Promise<GuessSongRecord | null>;
  save(record: GuessSongRecord): Promise<void>; // upsert by ISRC
}
interface GuessDeps {
  songs: GuessSongStore; deezer: DeezerClient; musicbrainz: MusicbrainzClient;
  download: (url: string) => Promise<Uint8Array>; decode: (bytes: Uint8Array) => Promise<DecodedAudio>;
  now: () => Date; onError: (error: unknown) => void;
}
prepareGuessSong(record: TrackRecord, deps: GuessDeps): Promise<GuessSongRecord | null>; // never throws
```

- [ ] **Step 1: Failing tests**
  - First use saves two clips. Second use returns the same record with no Deezer call, download or decode.
  - An older `version` is cut again.
  - Album by the song's artist with type `album`: Deezer title and cover, `firstAlbum` not called.
  - Another artist's compilation: `firstAlbum` title and the artist photo. A single: `firstAlbum` title and the cover.
  - MusicBrainz throws: record saved with clips and `factsDone: false`, `onError` called. The next use asks MusicBrainz
    again, downloads nothing and saves `factsDone: true`.
  - No recording id: `coverCount` null, `factsDone: true`.
  - No preview, download error, decode error, silent audio: null, nothing saved.
  - The saved record contains no preview url (search its JSON for `dzcdn.net/` plus the fake preview path).
  - Integration: clips come back byte for byte as `Uint8Array`; saving twice leaves one document.
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3: Implement.** Seed the clip choice with `createRng(isrc)`. The ISRC is the Mongo `_id`; no expiry index.
- [ ] **Step 4:** Run all checks and `pnpm test:int`, expect PASS.

---

### Task 6: Reveal facts

**Files:**

- Create: `server/src/guess/{impact,buildGuessCard}.ts` with tests
- Modify: `server/src/templates/wikiFacts.ts` (export `sentencesOf`), `server/src/consts/guess.consts.ts`

**Interfaces produced:**

```ts
impactOf(input: {
  wiki: { extract: string; url: string } | null; coverCount: number | null; viewCount: number | null;
}): Impact | null;
interface PreparedGuess { track: QuizTrack; stored: StoredCard }
buildGuessCard(input: {
  track: QuizTrack; record: TrackRecord; song: GuessSongRecord; viewCount: number | null; allTracks: QuizTrack[];
}): PreparedGuess;
```

- [ ] **Step 1: Failing tests** (invented Wikipedia-style sentences)
  - Order inside Wikipedia text: chart peak, then award, then sales or streams, then radio, wherever they sit.
  - Skipped: a sentence with "version" or "cover", one over 200 characters, and the article's first sentence.
  - No usable sentence: 5 covers give `MusicBrainz lists 5 covers of it.`, 4 give nothing. Then 12,400,000 views give
    `The video in your playlist has 12 million YouTube views.`, 9,999,999 give null.
  - Card: text `Which song is this?`, clue `{ triesLeft: 3, blanks: '______', clip: 1 }`, `options: null`,
    `trackNumbers: []`, topic `STORIES`. `JSON.stringify(stored.card)` holds no title, artist or ISRC.
  - Reveal: explanation `This was "Zombie" by The Cranberries.`; year from `QuizTrack.year` (untrusted is null); story is
    the first `track.wiki` fact that differs from the impact sentence, with its url. A cover song uses no Wikipedia text.
  - `otherTitles` holds every other quiz song's accepted titles. Fingerprint is `guessSong|{isrc}|-`.
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3: Implement.** Patterns go in `guess.consts.ts`. When `track.wiki` is null for a cover, pass `wiki: null`;
      a non-cover with no hook facts may still use its extract for impact. Round views down to whole millions.
- [ ] **Step 4:** Run all checks, expect PASS.

---

### Task 7: Fit guess cards into the quiz

**Files:**

- Create: `server/src/guess/{hideSongs,placeGuessCards}.ts` with tests, `server/src/quiz/quizGuard.guess.test.ts`
- Modify: `server/src/config/templates.config.ts`, `server/src/templates/pick/{pickCards,pickRules,seatFirst}.ts`,
  `server/src/types/{arrange,quiz}.types.ts`, `server/src/quiz/arrange/{arrangeQuiz,pickClue}.ts`,
  `server/src/quiz/buildQuiz.ts`, and callers that build a `BuildQuizContext` (guard helpers, `sampleQuizzes.ts`)

**Interfaces**

- Consumes: `PreparedGuess`, `mentionsSong`.
- Produces:

```ts
// templates.config.ts replaces cardsPerQuiz-only counting; index = number of guess cards
cardMixes: [
  { cards: 10, formats: { swipe: 5, single: 3, multi: 2 } },
  { cards: 9, formats: { swipe: 5, single: 2, multi: 2 } },
  { cards: 8, formats: { swipe: 4, single: 2, multi: 2 } },
];
interface CardMix { cards: number; formats: Record<'swipe' | 'single' | 'multi', number> }
pickCards(findings, history, rng, mix: CardMix): PickResult;
interface HiddenSong { number: number; title: string }
findingNamesHidden(finding: Finding, hidden: HiddenSong[]): boolean;
candidateNamesHidden(candidate: DykCandidate, hidden: HiddenSong[]): boolean;
placeGuessCards(items: ArrangedItem[], guesses: PreparedGuess[], rng: Rng): ArrangedItem[];
// BuildQuizContext gains `guesses: PreparedGuess[]`; ArrangeContext gains `hidden: HiddenSong[]`.
```

- [ ] **Step 1: Failing tests**
  - `findingNamesHidden` is true for a hidden number in `trackNumbers` or `extraFacts`, and for a hidden title in any slot
    or option label. The false "longest" swipe names the true longest song only in its `topValue` slot.
  - `candidateNamesHidden` checks both `touches` and text.
  - `placeGuessCards`: 8 cards plus 2 gives one guess in positions 1-5 and one in 6-9, never adjacent, for 200 seeds. The
    last card is unchanged (the clue's payoff). One guess is never last.
  - Guard, `GUARD_TRACKS`, 50 seeds, 2 guess songs: 10 cards, 2 guess, and `mentionsSong` is false for every other card's
    prompt, options, explanation and did-you-know. Every "oldest/newest/longest/shortest" answer holds over all songs.
  - `guesses: []` gives exactly today's quiz for 50 seeds: save the current output's hash in the test before changing code.
  - A small one-artist playlist and one with missing data never return fewer cards than with `guesses: []`.
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3: Implement.** Checks still get all tracks; drop findings after they run, and candidates and clues before
      one is chosen. Pass `mix` through `fitsRules`, `scoreOf` and `seatFirst`; it replaces `TEMPLATES.cardsPerQuiz` and
      `formatCounts` there. `buildQuiz` tries all guesses, then one fewer, down to none, each with a fresh
      `createRng(seed)`. It keeps the first full 10-card quiz, else the one with most cards (tie: more guess cards).
- [ ] **Step 4:** Run all checks, expect PASS. Also run `pnpm cards:sample` and confirm it prints.

---

### Task 8: Prepare guess songs when a quiz is generated

**Files:**

- Create: `server/src/guess/{pickGuessTracks,prepareGuesses}.ts` with tests
- Modify: `server/src/quiz/{generateQuiz,fakeQuizDeps}.ts`, `server/src/types/quiz.types.ts`,
  `server/src/app/startServer.ts`, `shared/src/schemas/quiz.schemas.ts`, and the generate and route tests

**Interfaces**

- Consumes: `prepareGuessSong`, `buildGuessCard`, `GuessDeps`.
- Produces:

```ts
pickGuessTracks(tracks: QuizTrack[], history: PlayHistory, rng: Rng): QuizTrack[]; // whole order to try
prepareGuesses(input: {
  tracks: QuizTrack[]; records: TrackRecord[]; views: Map<string, number>; // by ISRC
  history: PlayHistory; seed: string;
}, deps: GuessDeps): Promise<PreparedGuess[]>;
// QuizDeps gains `guess: GuessDeps`. StoredQuiz gains `tries: Record<string, GuessTry[]>`.
interface GuessTry { guess: string | null; correct: boolean }
```

- [ ] **Step 1: Failing tests**
  - Order: fresh songs first, then the ones guessed longest ago. Left out: "Up", a Hebrew title, and both songs when two
    share a title.
  - 11 songs give 1 guess, 12 give 2. First song unusable: the next is used. All unusable: it stops after 4 and the quiz
    still has 10 normal cards.
  - `/generate`: no `tracks` key. The full response text holds no guess song title, ISRC or
    Deezer id. (An artist may appear on another card, so check the artist only on the guess card.)
  - `tries` starts as `[]` for each guess card id, using the final `c1`-`c10` ids.
  - Two quizzes from one playlist: a song used again causes no second download.
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3: Implement.** Use `createRng(`${seed}-guess`)` so the other cards' randomness stays its own. Prepare songs one
      after another. Views come from the matched playlist video. `startServer` wires the store, `downloadPreview` with
      `deps.fetch`, `decodeMp3`, and an `onError` that logs through `describeError`.
- [ ] **Step 4:** Run all checks and `pnpm test:int`, expect PASS.

---

### Task 9: Guess, clip and summary routes

**Files:**

- Create: `server/src/guess/{guessCard,readClip}.ts` with tests, `server/src/routes/quiz.guess.routes.test.ts`
- Modify: `server/src/routes/quiz.routes.ts`, `server/src/db/{createQuizStore,FakeQuizStore}.ts`,
  `server/src/db/quizStore.int.test.ts`, `server/src/types/quiz.types.ts`, `server/src/quiz/summarizeQuiz.ts`,
  `shared/src/schemas/quiz.schemas.ts`

**Interfaces produced:**

```ts
guessCard(quizId: string, request: GuessRequest, quizzes: QuizStore): Promise<GuessResponse>;
readClip(quizId: string, cardId: string, clip: 1 | 2, deps: QuizDeps): Promise<Uint8Array>;
QuizStore.recordTry(
  id: string, cardId: string, usedTries: number, entry: GuessTry, final: QuizAnswerEntry | null,
): Promise<boolean>;
// QuizAnswerEntry.answer becomes AnswerValue | null (null = skipped on the last try)
// QuizSummaryResponse gains `tracks: QuizTrackListItem[] | null`
```

- [ ] **Step 1: Failing tests**
  - Wrong, wrong, wrong on Zombie: clues are `{ triesLeft: 2, blanks: '______', clip: 1 }`, then
    `{ triesLeft: 1, blanks: 'z____e', clip: 2 }`, then done with `correct: false`, `solvedOnTry: null`.
  - Right on try 2: `correct: true`, `solvedOnTry: 2`, 1 point in the summary. Skip uses a try.
  - A guess after done gives 409 `ALREADY_ANSWERED`. `/guess` on a swipe card and `/answer` on a guess card give 400
    `WRONG_ANSWER_TYPE`.
  - Clip 1 is always served. Clip 2 gives 403 `CLIP_LOCKED` after 0 and 1 tries, 200 after 2, and 200 once done. Clip 3 or a
    normal card gives 404 `CLIP_NOT_FOUND`.
  - Clip headers: `content-type: audio/wav`, `cache-control: no-store`. No header, "try again" body or error holds the title,
    artist or ISRC.
  - Summary: `tracks` is null until every card is answered, then the full list. Unfinished guess cards have `reveal: null`.
    A finished one keeps `solvedOnTry`.
  - Integration: two parallel `recordTry` calls with the same `usedTries` give one true and one false, and one stored try.
- [ ] **Step 2:** Run, expect FAIL.
- [ ] **Step 3: Implement.** `recordTry` is a single `updateOne`: the filter needs `tries.{cardId}` to have size `usedTries` and
      no answer for the card; it pushes the try and, when final, the answer. Take `cardId` for that path only from the
      stored quiz, never straight from the request. False means `TRY_CONFLICT`, message `That try was already sent`.
- [ ] **Step 4:** Run all checks and `pnpm test:int`, expect PASS.

---

### Task 10: Test page, docs and a real play

**Files:**

- Create (not in git): `playground/index.html`, `playground/serve.mjs`
- Modify: `.gitignore`, `README.md`, `CLAUDE.md`, `.claude/rules/data-privacy.md`,
  `docs/superpowers/specs/2026-12-16-playlist-quiz-design.md`

- [ ] **Step 1:** Add `playground` to `.gitignore` and `eslint.config.js` `globalIgnores`. `serve.mjs` uses only `node:http`, serves the page
      on `localhost:5050` and forwards `/api` to `localhost:4000`.
- [ ] **Step 2:** The page: paste a playlist link, import, generate, play all four card formats, see reveals and the
      summary. Guess card: play button, monospace blanks, text box, Guess, Skip, tries left. Buttons are off while a
      request runs. Put API text on the page with `textContent`, never `innerHTML`.
- [ ] **Step 3: Docs.** Data privacy: at most two 1-second clips per song in Mongo, never the preview or its link, no clips in
      git. README and `CLAUDE.md`: the two new endpoints, `guess/` folder and the new card. Main spec: `tracks` moved to
      the summary, clips are stored, the guess card exists. README also notes Deezer's terms need a check before a
      public launch.
- [ ] **Step 4: Proof.** All checks, `pnpm test:int` and `pnpm eval:free` pass. `git status` shows no `playground/`. With the
      server running, Michael plays two quizzes from one real playlist: every clip is audible, try 3 plays a different
      second, reveal facts are right, and the browser's network tab shows no title before a card is done. Count
      `guessSongs` documents before and after replaying a song: no second copy.
- [ ] **Step 5:** Run the `phase-gate` skill, then stop for "gate passed".
