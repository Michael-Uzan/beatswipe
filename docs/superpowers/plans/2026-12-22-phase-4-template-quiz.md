# Phase 4 — Template Quiz Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A fully playable 10-card quiz with no AI: `POST /api/quiz/generate` enriches the playlist, runs ~35 fact checks plus music-connected anchor comparisons, picks 10 cards (format mix, ≤ 3 anchors, no repeats from the playlist's last 7 quizzes) and stores the quiz; `POST /api/quiz/:quizId/answer` grades a card and returns the reveal with an always-present music "did you know"; `GET /api/quiz/:quizId/summary` returns score and review.

**Architecture:** Enriched `TrackRecord`s become `QuizTrack`s (one normalized view where `null` = unknown and the cover/untrusted-year/BPM rules are applied once). Pure **checks** turn tracks (+ anchors) into **findings** with the truth already computed; **wording tables** (2–4 phrasings per check × format) are rendered by a slot filler that throws on any unfilled slot; a seeded **picker** chooses 10. Only checks decide truth. Quizzes live in a Mongo `quizzes` collection (TTL 7 days) that also serves as play history for the no-repeat rule.

**Tech Stack:** as phase 3. No new runtime dependencies (anchors are JSON read with import attributes; seeded RNG is a 10-line mulberry32 in `utils/`).

**Spec:** `docs/superpowers/specs/2026-12-22-phase-4-card-catalog-design.md` (approved 2026-12-22) — primary. Parent: `docs/superpowers/specs/2026-12-16-playlist-quiz-design.md` §6 (endpoints), §7 (`quizzes`), §11 (min 10 tracks → 422), §13 (Track N numbering, multi all-or-nothing).

## Global Constraints

- Everything in phase 0–3 Global Constraints still holds: ≤ 150 lines per source file (300 per test), ESLint rules, `.claude/rules/*` placement + naming, TDD, fakes not mocks, `pnpm test` offline, explicit staging by name, **no commit before "gate passed"**, never read `.env*`.
- Branch: `feat/phase-4-template-quiz`, cut from `origin/main`; bring the spec + this plan along. One PR.
- **No real lyrics in git** (phase 3 rule, repo is public): test fixtures use invented lyrics; the recorded enriched fixture (Task 15) stores `chorusQuote: null`. *This corrects spec §12, which said real chorus quotes were safe to commit.*
- Lyrics on a card: max `chorusMaxLines: 2` and ≤ 25 words.
- Code always computes the answer. Missing data never counts as "different"/"no". One-way checks never emit `truth: false`.
- Only anchors with `status: 'approved'` reach cards. Starter anchors are committed as `draft` until Michael reviews them (Task 9 gate).
- "Did you know" is always present and always a music fact.
- All tuning numbers live in `server/src/config/templates.config.ts` (values below, copied from the spec); no magic numbers in checks.
- `currentYear` and the seed are injected — no `new Date()` / `Math.random()` inside templates.

```ts
// server/src/config/templates.config.ts
export const TEMPLATES = {
  cardsPerQuiz: 10,
  formatCounts: { swipe: 5, single: 3, multi: 2 },
  maxAnchorCards: 3,
  maxCardsPerTrack: 3,
  maxCardsPerTopic: 3,
  nearMissCards: { min: 2, max: 3 },
  recentQuizzesToSkip: 7,
  minQuizTracks: 10,
  quizTtlDays: 7,
  chorusMaxLines: 2,
  bpm: { min: 60, max: 200, runAbove: 150, cpr: { min: 100, max: 120 }, house: { min: 120, max: 130 } },
  margins: {
    durationSec: 10, durationRatio: 0.1, bpm: 3, runBpm: 5, rankRatio: 0.2, longestGapSec: 10,
    rangeOutsideRatio: 0.1, djMixSmoothPct: 3, djMixFalsePct: 8, dancefloorStopPct: 15, dancefloorFalsePct: 5,
  },
  falseShift: {
    obvious: { years: 10, bpm: 30, durationSec: 60 },
    near: { years: [2, 4], bpm: [8, 15], durationSec: [20, 40] },
  },
} as const;
```

## Review Focus

1. **Sparse playlist** (no BPM anywhere, MusicBrainz failed for half, few choruses) → still 10 cards from what exists, or `partial: true` with fewer; never a card built on missing data, never a crash. → Task 13 test `a playlist with only years and lengths still builds a quiz`.
2. **Ties** (two songs share the oldest year, equal rank, same length) → no "oldest/longest/most popular" card at all, rather than a coin-flip answer. → Task 4 + Task 8 tests.
3. **Answers leaking or bad answer calls** — `/generate` must not contain `correct`, `truth`, `reveal`; answering twice, an unknown card, an expired quiz, or a boolean sent to a multi card → 409 / 404 / 404 / 400. → Task 14 tests.
4. **Replays exhausting fresh cards** (8th quiz of a 10-song playlist) → picker falls back to least-recently-seen fingerprints and still returns 10. → Task 12 test.
5. **Chorus edge cases** — the blank word appears twice in the line, apostrophes/punctuation (`don't`, `love,`), a chorus over 25 words → all occurrences blanked, words compared normalized, long choruses trimmed to 2 lines/25 words or skipped. → Task 7 tests.

---

### Task 1: Branch + phase 3 deferred minor

**Files:**
- Modify: `server/src/import/matchVideos.ts`, `server/src/types/import.types.ts`, `server/src/app/buildImportDeps.ts`, `server/src/import/fakeImportDeps.ts`
- Test: `server/src/import/matchVideos.test.ts`

**Interfaces:**
- Produces: `ImportDeps.onLookupError: (error: DeezerError) => void` — called before a video becomes `lookupFailed`; real wiring logs `describeError(error)` (same pattern as `EnrichDeps.onSourceError`).

- [ ] **Step 1:** `git fetch && git switch -c feat/phase-4-template-quiz origin/main`; copy in the spec + this plan (untracked files).
- [ ] **Step 2: Failing test** `a deezer failure reports its cause before marking lookupFailed` — fake Deezer throws `DeezerError` with cause `ECONNRESET`; assert the hook received it and the match is `lookupFailed`.
- [ ] **Step 3:** `pnpm test` → FAIL. Implement. `pnpm test && pnpm lint && pnpm typecheck && pnpm knip` → PASS.
- [ ] **Step 4:** Stage by name.

### Task 2: Shared quiz contract

**Files:**
- Create: `shared/src/consts/quiz.consts.ts`, `shared/src/schemas/quiz.schemas.ts`, `shared/src/types/quiz.types.ts`
- Modify: `shared/src/index.ts`, `shared/src/consts/apiError.consts.ts`, `server/src/consts/apiError.consts.ts`
- Test: `shared/src/schemas/quiz.schemas.test.ts`

**Interfaces (produces):**
- Consts: `CARD_FORMAT { swipe, single, multi }` · `TOPIC { musicTheory: 'MUSIC_THEORY', lyrics: 'LYRICS', releaseHistory: 'RELEASE_HISTORY', artistsCredits: 'ARTISTS_CREDITS', coversSamples: 'COVERS_SAMPLES', stories: 'STORIES', songStats: 'SONG_STATS' }` · `CARD_ORIGIN { template, ai }` · `ANCHOR_WORLD { theory, instruments, legends, screenSport, ancient, science }`.
- Schemas (all `.strict()`):
  - `quizCardSchema` — `{ id, format, text, options: {id,label}[] | null, trackNumbers: number[], topics: Topic[] (1–2), origin, anchorWorld: AnchorWorld | null }` — **no answer fields**.
  - `quizTrackListItemSchema` — `{ trackNumber, artist, title }`.
  - `generateQuizRequestSchema` `{ playlistId }` · `generateQuizResponseSchema` `{ quizId, tracks, cards: QuizCard[], partial: boolean }`.
  - `answerRequestSchema` — `{ cardId, answer: boolean | string | string[] }`.
  - `revealSchema` — `{ correct: boolean, correctAnswer: boolean | string | string[], explanation: string, didYouKnow: { text, sourceUrl: string | null }, correctOptionIds: string[] | null }`.
  - `quizSummaryResponseSchema` — `{ quizId, score, total, bestStreak, cards: { card: QuizCard, answer: … | null, reveal: Reveal | null }[] }`.
- Types: `CardOption { id: string; label: string }` · `AnswerValue = boolean | string | string[]` · `QuizCard`, `Reveal`, `QuizTrackListItem`, `GenerateQuizResponse`, `QuizSummaryResponse` inferred from the schemas.
- API error codes: `notEnoughTracks` (422, details = unmatched `{ videoId, artist, title }[]`), `quizNotFound` (404), `cardNotFound` (404), `alreadyAnswered` (409), `wrongAnswerType` (400). Add `HTTP_STATUS.conflict: 409`.

- [ ] **Step 1: Failing tests:** `a card with a correct field is rejected` (strict) · `a card needs one or two topics` · `options are null on swipe cards` (refine) · `answer accepts boolean, option id, or option id list`.
- [ ] **Step 2:** FAIL → implement → `pnpm test && pnpm typecheck` PASS. Stage.

### Task 3: QuizTrack view, seeded RNG, fingerprint

**Files:**
- Create: `server/src/config/templates.config.ts` (block above), `server/src/types/templates.types.ts`, `server/src/templates/toQuizTrack.ts`, `server/src/utils/random.utils.ts`, `server/src/templates/fingerprint.ts`
- Test: next to each.

**Interfaces (produces):**
```ts
interface QuizTrack {
  number: number; isrc: string; artist: string; title: string; album: string;
  durationSec: number; rank: number;
  year: number | null;          // trusted release year only
  bpm: number | null;           // null outside TEMPLATES.bpm.min–max
  key: MusicalKey | null;
  writers: string[] | null; producers: string[] | null;   // null = MB not found
  isCover: boolean | null; basedOn: string[] | null;
  chorus: string[] | null;      // ≤ chorusMaxLines lines, ≤ 25 words, else null
}
function toQuizTrack(record: TrackRecord, number: number): QuizTrack
function createRng(seed: string): Rng      // Rng = { next(): number; int(maxExclusive): number; pick<T>(items: readonly T[]): T; shuffle<T>(items: readonly T[]): T[] }
function fingerprintOf(finding: Pick<Finding, 'checkId' | 'trackIsrcs' | 'anchorId'>): string   // `${checkId}|${sorted isrcs joined ','}|${anchorId ?? '-'}`
```
`createRng`: hash the seed to 32 bits (FNV-1a), then mulberry32.

- [ ] **Step 1: Failing tests:** `an untrusted year becomes unknown` · `a bpm of 240 is treated as a half/double-time error` · `a cover keeps its own year and length, never the original's` · `a missing musicbrainz result leaves writers unknown, not empty` · `the same seed gives the same sequence` · `fingerprint ignores track order and wording`.
- [ ] **Step 2:** FAIL → implement → PASS. Stage.

### Task 4: Check framework + RELEASE_HISTORY checks

**Files:**
- Create: `server/src/consts/templates.consts.ts` (`CHECK_ID` — every id from spec §6 + anchor check ids; `DIFFICULTY { obvious, near }`; `FACT_KEY { basedOn, writers, tempo, album, year }`), `server/src/templates/checks/releaseOrderChecks.ts` (`oldestNewest`, `orderOfThree`, `tenYearsLater`, `decadeSong`), `server/src/templates/checks/releaseAgeChecks.ts` (`ageAnchorLegal`, `parentSiblings`, `generation`), `server/src/templates/checks/falseValues.ts`
- Modify: `server/src/types/templates.types.ts`
- Test: next to each.

**Interfaces (produces):**
```ts
interface CheckContext { tracks: QuizTrack[]; currentYear: number; rng: Rng; anchors: Anchor[] }
type CardAnswer =
  | { format: 'swipe'; truth: boolean }
  | { format: 'single'; options: CardOption[]; correctId: string }
  | { format: 'multi'; options: CardOption[]; correctIds: string[] };
interface Finding {
  checkId: CheckId; topic: Topic; trackNumbers: number[]; trackIsrcs: string[];
  answer: CardAnswer; slots: Record<string, string>;   // pre-formatted ("Track 3 (\"Zombie\")", "1994", "4:12")
  difficulty: Difficulty; anchorId: string | null; anchorWorld: AnchorWorld | null;
  usedFacts: FactKey[];
}
type Check = (ctx: CheckContext) => Finding[];
function shiftValue(real: number, kind: 'years' | 'bpm' | 'durationSec', difficulty: Difficulty, rng: Rng): number
```
Each check returns **all** candidate findings it can prove (true and false variants); the picker chooses. Option ids are `a`–`d` in shuffled order. Spec §6 table gives each check's rule and margin; generation ranges (Pew): Boomers 1946–1964, Gen X 1965–1980, Millennials 1981–1996, Gen Z 1997–2012.

- [ ] **Step 1: Failing tests (one file per check file), e.g.:** `two songs tied for oldest give no oldest card` · `orderOfThree wrong options are real wrong orders` · `ten years later is skipped when it lands on the same year` · `a 1988 song is a near-miss false for 90s song` · `a song aged 21 gives no drinking-age card` · `parent gap of 19 gives no card` · `a 1997 song gives no gen z card (boundary)` · `tracks without a trusted year are never used` · `shiftValue never returns a value inside the margin`.
- [ ] **Step 2:** FAIL → implement → PASS. Stage.

### Task 5: MUSIC_THEORY checks

**Files:**
- Create: `server/src/utils/musicKey.utils.ts` (`semitoneOf(tonic)`, `camelotOf(key)`, `camelotCompatible(a, b)`, `relativeOf(key)`, `formatKey(key)` → `"A minor"`), `server/src/templates/checks/tempoChecks.ts` (`runTempo`, `cprTempo`, `houseTempo`, `djMix`, `dancefloorStops`), `server/src/templates/checks/keyChecks.ts` (`minorMajor`, `whichKey`, `sharedKey`, `relativeKeys`, `tuningNote`)
- Test: next to each.

Camelot table: minor `A♭m=1A … ` standard wheel (C major = 8B, A minor = 8A); compatible = same code, ±1 number (12↔1 wraps) same letter, or same number other letter. Relative: minor tonic + 3 semitones = major.

- [ ] **Step 1: Failing tests:** `A minor and C major are relatives` · `12A and 1A are compatible (wheel wraps)` · `a 118 bpm song gives no cpr card (inside the 3 bpm margin of 120)` · `dancefloor stops is only false when tempos are within 5%` · `djMix false needs an 8% gap or a key clash` · `which-key distractors are all different from the real key` · `a track with bpm but no key gives tempo cards only`.
- [ ] **Step 2:** FAIL → implement → PASS. Stage.

### Task 6: ARTISTS_CREDITS + COVERS_SAMPLES checks

**Files:**
- Create: `server/src/templates/checks/creditChecks.ts` (`manyWriters`, `footballTeamWriters`, `wroteAlone`, `sameProducer`, `sharedWriter`), `server/src/templates/checks/coverChecks.ts` (`isCover`, `whichIsCover`, `basedOn`)
- Test: next to each.

Name compare with `normalizeForCompare`. "Strong original" = `isCover === false` and the performing artist (normalized) is in its writers. `sharedWriter` multi options = only tracks with known writers.

- [ ] **Step 1: Failing tests:** `one-way credit checks never produce a false statement` · `a band whose members wrote the song never gets wroteAlone` · `which-is-cover uses only strong originals as wrong options` · `no which-is-cover card without three strong originals` · `basedOn false uses another real title, never an invented one` · `a track with unknown writers is never a sharedWriter option`.
- [ ] **Step 2:** FAIL → implement → PASS. Stage.

### Task 7: LYRICS checks

**Files:**
- Create: `server/src/consts/lyrics.consts.ts` (`STOP_WORDS`, `WORD_LIST { days, colors, numbers, bodyParts }`), `server/src/templates/checks/chorusChecks.ts` (`whichChorus`, `fillBlank`, `sharedBlank`), `server/src/templates/checks/chorusWordChecks.ts` (`wordListMention`, `fewWords`, `mostLove`), `server/src/templates/checks/chorus.fixtures.ts` (**invented** lyrics only)
- Test: next to each.

Blank word: not a stop word, ≥ 4 letters, every occurrence in the shown lines replaced by `___`. Distractors from other choruses, none appearing in the shown lines. `fewWords` counts distinct normalized words, skips 9–11.

- [ ] **Step 1: Failing tests:** the Review Focus #5 cases (`a blank word that appears twice is blanked twice` · `don't and love, compare as words`) · `a distractor that also appears in the line is never used` · `sharedBlank needs two or more choruses with the same word` · `a tie for most love gives no card` · `fewWords skips a chorus with 10 different words`.
- [ ] **Step 2:** FAIL → implement → PASS. Stage.

### Task 8: SONG_STATS checks

**Files:**
- Create: `server/src/templates/checks/statsChecks.ts` (`longestShortest`, `mostPopular`, `hiddenGem`, `popularDespiteAge`), `server/src/templates/checks/albumChecks.ts` (`sameAlbum`, `titleTrack`, `artistMost`), `server/src/templates/checks/allChecks.ts` (`SONG_CHECKS: readonly Check[]` — every song check from Tasks 4–8)
- Test: next to each.

- [ ] **Step 1: Failing tests:** `longest is skipped when the runner-up is within 10 seconds` · `most popular is skipped when the next rank is within 20%` · `same album is one-way` · `title track compares normalized titles` · `artist most needs a unique top artist with 2+ songs`.
- [ ] **Step 2:** FAIL → implement → PASS. Stage.

### Task 9: Anchor library — schema, starter set, review page

**Files:**
- Create: `server/src/schemas/anchor.schemas.ts`, `server/src/types/anchor.types.ts`, `server/src/consts/anchor.consts.ts` (`ANCHOR_KIND { duration, year, span, rate, count, distance, fact }`, `ANCHOR_STATUS { draft, approved }`, `COMPARISON { more, less, fitsTimes, before, after, inside, outside, fact }` → type `Comparison`), `server/src/config/anchors/{theory,instruments,legends,screenSport,ancient,science}.json`, `server/src/config/anchors/loadAnchors.ts`, `server/scripts/anchorsReview.ts`, `docs/anchors.md` (generated)
- Modify: `server/package.json` (`"anchors:review": "tsx scripts/anchorsReview.ts"`), root `package.json` (`"anchors:review": "pnpm --filter server anchors:review"`)
- Test: `server/src/config/anchors/loadAnchors.test.ts`, `server/scripts/anchorsReview.test.ts`

**Interfaces (produces):**
```ts
interface Anchor {
  id: string; world: AnchorWorld; kind: AnchorKind; status: AnchorStatus;
  value: number | null; range: { min: number; max: number } | null;   // exactly one set (fact kind: both null, has `truth: boolean`)
  unit: string; subject: string; fact: string; didYouKnow: string;
  sources: { url: string; checkedAt: string }[];   // ≥ 1, covers fact + didYouKnow
}
function loadAnchors(options?: { approvedOnly: boolean }): Anchor[]   // default approvedOnly: true
function renderAnchorsReview(anchors: Anchor[]): string              // markdown: one table per world
```

- [ ] **Step 1: Failing tests:** `every anchor has a source, a did-you-know and exactly one of value or range` · `anchor ids are unique across worlds` · `draft anchors are not loaded for cards` · `docs/anchors.md matches the JSON` (compares `renderAnchorsReview(loadAnchors({approvedOnly:false}))` to the file).
- [ ] **Step 2:** FAIL → implement schema/loader/review script.
- [ ] **Step 3: Research the starter set (~15).** At least 2 per world and every kind at least once (duration, year, span, rate, count, distance, fact). Use spec §7.3 seeds. For **each** claim (fact + didYouKnow) do a web search, keep only claims a reliable page states plainly, record the URL + today's date; drop anything unconfirmed. Every didYouKnow is a music fact. Content rules: spec §7.2. All `status: "draft"`.
- [ ] **Step 4:** `pnpm anchors:review` → writes `docs/anchors.md`; `pnpm test` PASS.
- [ ] **Step 5: STOP — Michael reviews `docs/anchors.md`**, flips approved ones to `"approved"` (or asks for changes), regenerate. Continue only after his OK. Stage.

### Task 10: Anchor engine — measures, comparisons, anchor checks

**Files:**
- Create: `server/src/templates/anchors/measuresOf.ts`, `server/src/templates/anchors/compareToAnchor.ts`, `server/src/templates/anchors/anchorChecks.ts`, `server/src/templates/anchors/anchors.fixtures.ts` (approved test anchors, invented ids)
- Test: next to each.

**Interfaces (produces):**
```ts
interface Measure { kind: AnchorKind; value: number; label: string; trackNumbers: number[]; trackIsrcs: string[]; topic: Topic }
function measuresOf(tracks: QuizTrack[], currentYear: number): Measure[]
// duration: each track, shortest, longest, Tracks A–B (3 consecutive), whole playlist · year: each track, oldest, newest
// span: age of each track, gap of each pair (cap 10 pairs) · rate: each bpm · count: writers, distinct chorus words, whole minutes
// distance: track length × 343 m/s (sound) and × 5 km/h (walking, stated on the card)
function compareToAnchor(measure: Measure, anchor: Anchor, comparison: Comparison, rng: Rng): Finding | null
// null when inside the margin (spec §7.2 margins) · 'fitsTimes' slot n = floor(measure / anchor)
const ANCHOR_CHECKS: readonly Check[]   // swipe per measure×anchor; single "which song…" and multi "which songs…" over track measures of one kind
```
Topic of an anchor finding = measure's topic (spec §10); `anchorWorld` set; `usedFacts` empty.

- [ ] **Step 1: Failing tests:** `a 3:05 song against a 3:00 boxing round gives no card (inside margin)` · `a range anchor fires only well outside the range` · `the anchor's own year gives no before/after card` · `fits-times count is computed, never rounded up` · `multi options are only tracks that have the measure` · `fact-kind anchors keep their fixed truth`.
- [ ] **Step 2:** FAIL → implement → PASS. Stage.

### Task 11: Wording, renderer, explanation, did-you-know

**Files:**
- Create: `server/src/templates/wording/*.wording.consts.ts` (one per topic + `anchor.wording.consts.ts`), `server/src/templates/render/fillSlots.ts`, `server/src/templates/render/renderCard.ts`, `server/src/templates/render/didYouKnowFor.ts`
- Test: next to each; `server/src/templates/wording/allWording.test.ts`

**Interfaces (produces):**
```ts
type WordingTable = Record<CheckId, Partial<Record<CardFormat, { prompts: string[]; explanation: string }>>>  // prompts: 2–4
function fillSlots(template: string, slots: Record<string, string>): string   // throws `unfilled slot {name}`
function renderCard(finding: Finding, id: string, rng: Rng, generalFacts: Anchor[]): StoredCard
interface StoredCard { card: QuizCard; answer: CardAnswer; reveal: Omit<Reveal, 'correct'>; fingerprint: string; anchorId: string | null; difficulty: Difficulty }
function didYouKnowFor(finding: Finding, tracks: QuizTrack[], generalFacts: Anchor[], rng: Rng): { text: string; sourceUrl: string | null }
```
Did-you-know order (spec §13): anchor → its `didYouKnow`; song card → first unused fact of its first track: basedOn → writers count → BPM/key → album → year; none → a `didYouKnow` from approved `theory`/`instruments` anchors. Explanation states the real numbers. Examples to match tone (spec §7.5): *"Usain Bolt's 100 m world record is 9.58 seconds. Could he run it 20 times during the shortest song here?"*; *"You could do CPR to {track} — it sits between 100 and 120 BPM."*

- [ ] **Step 1: Failing tests:** `every prompt of every check and format renders with fixture slots` (iterates all tables) · `an unfilled slot throws with its name` · `each check × format has 2 to 4 prompts` · `a song card without extra facts falls back to a theory fact` · `a did-you-know never repeats the fact the card asked about`.
- [ ] **Step 2:** FAIL → write wording + render → PASS. Stage.

### Task 12: Picker

**Files:**
- Create: `server/src/templates/pick/pickCards.ts`, `server/src/templates/pick/pickRules.ts` (rule predicates + relax order)
- Test: next to each.

**Interfaces (produces):**
```ts
interface PlayHistory { recent: { fingerprints: string[]; anchorIds: string[] }[] }   // newest first, ≤ recentQuizzesToSkip
function pickCards(findings: Finding[], history: PlayHistory, rng: Rng): { picked: Finding[]; partial: boolean }
```
Rules (spec §9): format counts 5/3/2; swipes ~half true (|true − false| ≤ 1); ≤ 3 anchor findings; each `checkId` once; each track ≤ 3; 2–3 `near`; ≤ 3 per topic. Fresh first: skip fingerprints/anchors in history; when short, take least-recently-seen (oldest quiz index) before relaxing. Relax order: topic spread → format mix → track cap. Still < 10 → `partial: true`.

- [ ] **Step 1: Failing tests:** `picks 5 swipe 3 single 2 multi when available` · `never more than 3 anchor cards` · `a fingerprint from the last 7 quizzes is skipped` · `the 8th replay of a small playlist still gets 10 cards from least-recently-seen` · `relaxes topic spread before format mix` · `returns partial when fewer than 10 can be picked` · `same seed, same picks`.
- [ ] **Step 2:** FAIL → implement → PASS. Stage.

### Task 13: Quiz store + buildQuiz + grading + summary

**Files:**
- Create: `server/src/types/quiz.types.ts`, `server/src/db/FakeQuizStore.ts`, `server/src/quiz/buildQuiz.ts`, `server/src/quiz/gradeAnswer.ts`, `server/src/quiz/summarizeQuiz.ts`
- Modify: `server/src/db/createMongoStores.ts` (+ `createQuizStore`; split to `server/src/db/createQuizStore.ts` if > 150 lines), `server/src/db/ensureIndexes.ts` (TTL index `createdAt` `expireAfterSeconds = quizTtlDays × 86400`; index `{ playlistId: 1, createdAt: -1 }`), `server/src/consts/db.consts.ts` (`quizzes`), `server/src/types/store.types.ts`
- Test: next to each; `server/src/db/mongoStores.int.test.ts`

**Interfaces (produces):**
```ts
interface StoredQuiz { id: string; playlistId: string; seed: string; createdAt: Date; tracks: QuizTrackListItem[];
  cards: StoredCard[]; answers: { cardId: string; answer: AnswerValue; correct: boolean }[]; partial: boolean }
interface QuizStore {
  create(quiz: Omit<StoredQuiz, 'id'>): Promise<StoredQuiz>;
  findById(id: string): Promise<StoredQuiz | null>;
  recentHistory(playlistId: string, limit: number): Promise<PlayHistory>;
  recordAnswer(id: string, entry: StoredQuiz['answers'][number]): Promise<boolean>;  // false if that card already answered (atomic: filter answers.cardId $ne)
}
function buildQuiz(tracks: QuizTrack[], ctx: { currentYear: number; seed: string; anchors: Anchor[]; history: PlayHistory }): { cards: StoredCard[]; partial: boolean }
function gradeAnswer(stored: StoredCard, answer: AnswerValue): Reveal    // throws AppError wrongAnswerType on shape mismatch; multi = all-or-nothing, set equality
function summarizeQuiz(quiz: StoredQuiz): QuizSummaryResponse           // bestStreak = longest run of correct in card order
```

- [ ] **Step 1: Failing tests:** Review Focus #1 `a playlist with only years and lengths still builds a quiz` · `multi is correct only with exactly the right set` · `a boolean answer to a multi card is a wrong answer type` · `best streak counts the longest run, not the last` · int: `a card can be answered once even with two requests at once` · int: `recent history returns the newest 7 quizzes of that playlist only`.
- [ ] **Step 2:** FAIL → implement → `pnpm test && pnpm test:int` PASS. Stage.

### Task 14: Routes + wiring

**Files:**
- Create: `server/src/routes/quiz.routes.ts`, `server/src/quiz/generateQuiz.ts`, `server/src/quiz/fakeQuizDeps.ts`
- Modify: `server/src/types/app.types.ts` (`quizDeps: QuizDeps`), `server/src/app/createApp.ts`, `server/src/app/startServer.ts`, `server/src/app/fakeAppDeps.ts`
- Test: `server/src/routes/quiz.routes.test.ts`, `server/src/routes/quiz.int.test.ts`

**Interfaces (produces):**
```ts
interface QuizDeps { enrich: EnrichDeps; quizzes: QuizStore; anchors: Anchor[]; newSeed: () => string; currentYear: () => number }
function generateQuiz(playlistId: string, deps: QuizDeps): Promise<GenerateQuizResponse>
// enrichPlaylist → < minQuizTracks → AppError notEnoughTracks (422, details = unmatched videos) → findMany → toQuizTrack(numbered as enrich summary)
// → recentHistory(playlistId, recentQuizzesToSkip) → buildQuiz → create → response (cards only, no answers)
```
Routes: `POST /api/quiz/generate` (`validateBody(generateQuizRequestSchema)`), `POST /api/quiz/:quizId/answer`, `GET /api/quiz/:quizId/summary`. Real `newSeed` = `randomUUID()`; anchors loaded once at startup with `loadAnchors()`.

- [ ] **Step 1: Failing tests:** Review Focus #3 — `generate response contains no answers` (deep scan for `truth`, `correct`, `reveal`, `correctId`) · `answering twice is a 409` · `an unknown card is a 404` · `an unknown quiz is a 404` · `a boolean on a multi card is a 400` · `9 matched tracks is a 422 listing the unmatched videos` · int: `generate, answer all 10, summary shows the score`.
- [ ] **Step 2:** FAIL → implement → `pnpm test && pnpm test:int` PASS. Stage.

### Task 15: Enriched fixture + `cards:sample`

**Files:**
- Create: `server/evals/cards/recordEnriched.ts`, `server/evals/cards/sampleCards.ts`, `server/evals/datasets/cards/enriched-tracks.json` (recorded)
- Modify: `server/package.json` (`"eval:record-enriched"` with `--env-file-if-exists=../.env`, `"cards:sample"`), root `package.json` (`"cards:sample"`)
- Test: `server/evals/cards/sampleCards.test.ts`

`recordEnriched` reuses `runEnrichEval`'s wiring (live sources, replayed imports, ~15 min) and saves per playlist the numbered `TrackRecord`s **with `chorusQuote` set to null** (Global Constraints). `sampleCards [--count 50] [--playlist <mongoId>]` — default reads the fixture; `--playlist` reads local Mongo (real choruses, never written to git); prints each rendered card, the correct answer and the reveal; uses all anchors incl. drafts, labelled `[draft]`.

- [ ] **Step 1: Failing test:** `the recorded fixture has no chorus text` · `sample output shows answer and did-you-know for every card` (on a tiny inline fixture).
- [ ] **Step 2:** Implement; Michael runs `pnpm --filter server eval:record-enriched` (live, ~15 min) — or the builder, if allowed.
- [ ] **Step 3:** `pnpm cards:sample` → 50 cards print. **Michael reads them**; fix awkward wording / margins he flags. Stage.

### Task 16: Docs + phase gate

**Files:**
- Modify: `README.md` (status line → phase 4; endpoints `/api/quiz/generate`, `/answer`, `/summary`; `templates/` + `quiz/` folders; `anchors:review`, `cards:sample`, `eval:record-enriched`; link `docs/anchors.md`), `CLAUDE.md` (Structure + Commands), `docs/superpowers/specs/2026-12-16-playlist-quiz-design.md` §12 row 4 → "prescan moved to phase 5"

- [ ] **Step 1:** Update docs.
- [ ] **Step 2:** `pnpm lint && pnpm typecheck && pnpm test && pnpm test:int && pnpm knip && pnpm format:check` → all PASS.
- [ ] **Step 3: Proof (parent §12):** play a full quiz in Postman/curl: import → generate → answer 10 → summary; paste real output.
- [ ] **Step 4:** Run the `phase-gate` skill; wait for "gate passed"; then `pr-ready`.
