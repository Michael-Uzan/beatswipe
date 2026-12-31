# Play-test fixes 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Distances people can picture, two multi cards in every quiz that can fill them, and reveals that explain themselves.

**Architecture:** Wording and clue fixes stay inside the existing checks. A `pickMany` helper gives multi cards 2–4 correct
options, and the picker seats multi cards first. A new `places` library (reviewed JSON, like anchors) feeds a comparison
engine that the fun-maths did-you-knows call.

**Tech Stack:** TypeScript (strict, ESM), Zod 4, Vitest. No new dependencies. Data: Wikidata, OSRM (OpenStreetMap).

**Spec:** `docs/superpowers/specs/2026-12-29-play-test-fixes-2-design.md`

## Global Constraints

- Branch `feat/play-test-fixes-2`. Implementers make no git writes; the reviewer (Opus) stages by name. Nothing is
  committed or pushed before Michael says so.
- Max 150 lines per source file, 300 per test. Braces always, blank line before every `return`, no inline logic in
  returned objects, `function` declarations, no single-letter names, sparse comments (non-obvious why only).
- Tuning values in `config/*.config.ts`, fixed sets in `consts/*.consts.ts`, types in `types/*.types.ts`.
- Invented lyrics only in tests and fixtures. The app and `pnpm test` never call Wikidata or OSRM.
- Outbound User-Agent is the existing app one (`BeatSwipe/0.1 (+repo url)`); reuse its constant.
- TDD: failing test first, run it, record RED.
- Checks after each task, run in parallel: `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm knip`, `pnpm format:check`.
  Never repo-wide `pnpm format`.

## Review Focus

- Playlist where every song is minor (or one decade): multi cards must not all become "pick everything" (Task 3).
- Playlist with no keys, years or tempos: still 10 cards where main gives 10, just fewer multi (Task 4).
- A song with length 0 inside 5-song or whole-playlist totals: left out of count and total (Task 7).
- Very short or very long totals with no matching place: no distance fact, no crash (Task 7).
- Road route that uses a ferry or a huge detour: never reaches a card (Task 6).

---

### Task 1: Clearer reveals

**Files:**

- Modify: `server/src/templates/checks/{keyChecks,extremeFindings,statsChecks,ageGapChecks}.ts`
- Modify: `server/src/templates/wording/{theory,stats,release}.wording.consts.ts`
- Modify: `server/src/quiz/arrange/{arrange.wording.consts,candidates}.ts`, `server/src/config/templates.config.ts`
- Test: the matching `*.test.ts` files, `server/src/quiz/quizGuard.test.ts`

**Interfaces:**

- Produces: `ExtremeInput.topText?: (top: QuizTrack) => string`, used for `{topValue}` on false swipes only.
- Produces config: `parentGap: { statedYears: 23, trueFrom: 26, falseFrom: 14, falseUpTo: 20 }`.

- [ ] **Step 1: Failing tests**
  - A440, F# minor song: prompt is one of `{Track}'s home note is A.` / `The home note of {track} is A.`; neither prompt nor
    explanation contains `440` or `rchestra`. False → `The home note of "X" is F#, not A.` True → `The home note of "X" is A.`
  - `candidatesFor` on a `tuningNote` finding: first candidate is exactly
    `Orchestras tune to A (440 Hz) so every instrument plays in tune together.`, tier `anchor`, source
    `https://en.wikipedia.org/wiki/A440_(pitch_standard)`. No other check gets it.
  - Longest, false swipe: `"X" runs 3:33; the longest song here is "Y" at 6:16.` True swipe: `"Y" runs 6:16; the longest
    song here is this one.` Same pair for shortest. The single-choice explanation is unchanged.
  - Parent truth by gap: 13 → none, 14 → false, 20 → false, 21 → none, 25 → none, 26 → true, 40 → true. Prompts still say
    `at least 23 years`. Explanation ends `: 26 years apart.` for a 26-year gap.
  - Same-year link: every phrasing contains the year.
- [ ] **Step 2: Run** `pnpm --filter server exec vitest run src/templates src/quiz`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** `tuningNote` passes slots `homeNote` and `noteTail` (`''` or `, not A`). `parentTruth` uses
      `trueFrom`; the `{parentGap}` slot uses `statedYears`; add a `gap` slot. Same-year copy, exactly:
      `{a} and {b} both came out in {year}.` / `{a} and {b} are the same age: both from {year}.` No extra spoiler code:
      the link already touches both songs' year, so `spoilsOthers` drops it when a card needs that year.
- [ ] **Step 4: Run** the task checks. Expected: all pass.

### Task 2: Clues that make sense

**Files:**

- Modify: `server/src/quiz/arrange/{clue.hints,arrange.wording.consts}.ts`, `server/src/templates/checks/keyChecks.ts`
- Test: `server/src/quiz/arrange/clues.test.ts`, `server/src/templates/checks/keyChecks.test.ts`

- [ ] **Step 1: Failing tests**
  - Title `With Or Without You (Remastered 2007)`, year 1987 → text is exactly
    `The version of "With Or Without You" here is a 2007 remaster. The song itself is older.`
  - Same with `(2009 Remaster)`. Title year earlier than the release year → no remaster clue.
  - Title `Summer '88 (Live)`, year 1995 → the clue quotes the full title, not the short label.
  - `whichKey` over seeds `s0`–`s19`, major and minor songs, also when all songs share one mode: always 2 major and 2 minor
    options, 4 different labels. `keyClue` then rules out exactly 2.
- [ ] **Step 2: Run** both files. Expected: FAIL.
- [ ] **Step 3: Implement.** Add `clueRemaster`; use it when the title matches `/remaster/i` and the shown year is after
      `track.year`. Replace `mixModes` with a fixed split: 1 wrong option in the song's own mode, 2 in the other. Other songs'
      real keys first, then neighbours, with `NEIGHBOUR_STEPS` applied to both modes so there are always enough.
- [ ] **Step 4: Run** the task checks. Expected: all pass.

### Task 3: Multi cards with 2, 3 or 4 correct

**Files:**

- Modify: `server/src/templates/checks/{checks.utils,keyChecks,releaseOrderChecks,tempoChecks}.ts`
- Modify: `server/src/templates/anchors/anchorChoiceChecks.ts`, `server/src/templates/render/cardSlots.ts`
- Modify: `server/src/templates/wording/{theory,release}.wording.consts.ts`, `server/src/config/templates.config.ts`
- Test: matching `*.test.ts`, `server/src/quiz/gradeAnswer.test.ts`, `server/src/quiz/arrange/clues.test.ts`
- If a checks file passes 150 lines, move its multi check to `server/src/templates/checks/multiChecks.ts`.

**Interfaces:**

- Produces: `pickMany(correct: string[], wrong: string[], rng: Rng): CardAnswer | null` in `checks.utils.ts`.
- Produces config: `multi: { allCorrectShare: 0.2 }`.
- `multiAnswer` now accepts 4 correct and 0 wrong. `sharedKey` and `sharedWriter` keep calling it with exactly 2.

- [ ] **Step 1: Failing tests**
  - `pickMany`, 6 correct and 6 wrong, 1,000 seeds: always 4 options; counts are only 2, 3, 4; share of 4 is 0.15–0.25.
  - 6 correct, 0 wrong: `null` in most seeds, otherwise 4 correct (never forced to "all"). 1 correct → `null`.
  - `minorMajor`, `decadeSong`, `runTempo` each give multi findings whose correct ids match the songs' real data.
    `runTempo` never lists a song within `margins.runBpm` of 150.
  - Grading: 4 correct and 3 picked → wrong; all 4 picked, any order → right.
  - Explanation joins three answers as `"A", "B" and "C"`.
  - No clue is planted for a `minorMajor` multi payoff.
- [ ] **Step 2: Run** `pnpm --filter server exec vitest run src/templates src/quiz`. Expected: FAIL.
- [ ] **Step 3: Implement.** `pickMany`: roll `rng.next() < allCorrectShare`; on a hit use 4 if possible; otherwise pick 2 or 3
      among the counts both lists can fill, else `null`. Checks keep their current `CHECK_ID`, so a quiz still shows one card per
      idea. `anchorWhichMany` uses `pickMany`; delete `MULTI_CORRECT`.
- [ ] **Step 4: Wording**, exactly:
  - minorMajor: `Which of these are in a {mode} key? Pick all that fit.` / `Which songs are written in {mode}? Pick all that fit.`
    → `{Answer}. Keys: {all.key}.`
  - decadeSong: `Which of these came out in the {decade}? Pick all that fit.` / `Which are {decade} songs? Pick all that fit.`
    → `{Answer}. Years: {all.year}.`
  - runTempo: `Which of these are fast enough to run to, over {above} BPM? Pick all that fit.` /
    `Building a running mix over {above} BPM: which songs make it? Pick all that fit.` → `{Answer}. Tempos in BPM: {all.bpm}.`
  - Anchor multi prompts end with `Pick all that fit.` too.
- [ ] **Step 5: Run** the task checks. Expected: all pass, including `allWording` and `renderCard` tests.

### Task 4: The picker keeps 5 / 3 / 2

**Files:**

- Modify: `server/src/templates/pick/pickCards.ts`
- Test: `server/src/templates/pick/pickCards.test.ts`, `server/src/quiz/quizGuard.test.ts`

- [ ] **Step 1: Failing tests**
  - Pool of 40 swipes, 10 singles and 2 multi cards placed last, 50 seeds: always 5 / 3 / 2.
  - Pool with 1 multi: 10 cards, 1 multi. Pool with none: 10 cards, not partial.
  - A fresh multi beats one shown in a recent quiz.
  - Guard, over `SEEDS` for the one-artist, wide-year and small playlists: whenever the findings hold 2 multi cards that fit
    together under the strict rules, the quiz has 2.
  - Guard, playlist with no keys, years or tempos: not partial wherever `main` is not partial. Record main's rate first.
- [ ] **Step 2: Run** both files. Expected: FAIL.
- [ ] **Step 3: Implement** `takeMultiFirst(pools, picked)`: runs before the main loop, only for `RELAX_LEVELS` with
      `formatMix: true`, fresh pool before stale, stops at `formatCounts.multi`. The rest of the loop is unchanged.
- [ ] **Step 4: Run** the task checks. Expected: all pass, and the guard's clue rate stays at or above `MIN_CLUE_RATE`.

### Task 5: Places library and comparison engine

**Files:**

- Create: `server/src/types/place.types.ts`, `server/src/schemas/place.schemas.ts`, `server/src/consts/place.consts.ts`
- Create: `server/src/config/places.config.ts`, `server/src/config/places/{loadPlaces,renderPlacesReview}.ts`
- Create: `server/src/places/{geo.utils,buildComparisons,findComparison,places.fixtures}.ts`
- Create: `server/scripts/placesReview.ts`; script `places:review` in both `package.json` files
- Test: next to each file

**Interfaces:**

- Produces types:
  - `City { id, name, region, famous: boolean, lat, lon, sources: string[], status }`
  - `Landmark { id, group, one: string, many: string, metres, modes: TravelMode[], sources: string[], status }`, with
    `{count}` in `many`, e.g. `one lap of a running track` / `{count} laps of a running track`
  - `Road { from: string, to: string, metres, status }`; `Places { cities, landmarks, roads }`
  - `TravelMode = 'sound' | 'drive' | 'walk'`; `status = 'draft' | 'approved'`
  - `Comparison { key, mode, metres, whole: boolean, placeIds: string[], text, sourceUrl }`
- Produces functions:
  - `loadPlaces(options?: { approvedOnly?: boolean }): Places` (same shape as `loadAnchors`)
  - `straightMetres(from: City, to: City): number` (haversine, radius 6,371,000)
  - `buildComparisons(places: Places): Comparison[]`
  - `findComparison(metres: number, mode: TravelMode, comparisons: Comparison[], rng: Rng): (Comparison & { phrase: string }) | null`
- Produces config: `PLACES = { tolerance: 0.1, aboutWithin: 0.02, parts: [1, 2, 3, 4], maxMultiple: 10, maxSoundKm: 6000 }`.

- [ ] **Step 1: Failing tests**
  - `straightMetres` London–Paris is 340–348 km. Same city → 0.
  - City pairs: same region, or both `famous`. No pair twice in reverse order. Each pair gives whole, half, third, quarter.
  - `drive` comparisons come only from `roads`; `sound` city comparisons only from straight-line distance.
  - Landmarks give multiples 1–10, and only for their own `modes`.
  - `findComparison`: every result is within 10%; a whole trip wins when one fits; nothing fits → `null`.
  - Phrases: within 2% → `about …`; real distance below the place → `almost …`; above → `just over …`. Examples:
    `almost a third of the way from London to Paris`, `about the distance from Boston to Providence`,
    `just over 2 laps of a running track`. Drive: `about the drive from Paris to Brussels`.
  - Loader: bad row fails with its id; a road naming an unknown city fails; drafts are dropped by default, along with roads
    whose city is a draft.
- [ ] **Step 2: Run** `pnpm --filter server exec vitest run src/places src/config/places`. Expected: FAIL.
- [ ] **Step 3: Implement** with fixtures only; the JSON files start as empty arrays. The review page has one table per group:
      name, length, all lengths found, source links, flag, status.
- [ ] **Step 4: Run** the task checks. Expected: all pass.

### Task 6: Fill the list — STOPS for Michael's review

**Files:**

- Create: `server/scripts/places/{placesSeed.consts,fetchCities,fetchLandmarks,fetchRoads,fetchPlaces}.ts`; script `places:fetch`
- Create: `server/src/config/places/{cities,landmarks,roads}.json`, `docs/places.md`
- Test: `server/scripts/places/*.test.ts` for the pure parts, with recorded sample responses

- [ ] **Step 1: Seed list.** Wikidata ids, each checked against its English label:
  - Cities by query: capitals of Europe, of South America, of the 50 US states, plus Washington, D.C.
  - Extra cities: São Paulo, Rio de Janeiro, Salvador, Medellín, Cali, Cartagena, Guayaquil, Cusco, Rosario, Córdoba,
    Valparaíso, Maracaibo; Jerusalem, Tel Aviv, Haifa, Beersheba, Eilat, Tiberias; New York.
  - `famous`: London, Paris, Rome, Berlin, Madrid, Amsterdam, New York, Washington, Boston, Buenos Aires, Rio de Janeiro, Tel Aviv.
  - 20 streets, 10 bridges, 10 buildings, 10 parks or canyons, 8+ sports sizes, 8+ ships and planes. Include the Eiffel Tower,
    Golden Gate Bridge, Champs-Élysées, Abbey Road, Olympic pool, running track, basketball court and soccer field.
- [ ] **Step 2: Failing tests** for the pure parts: feet and miles become metres; two lengths more than 5% apart are flagged and
      both listed; a route with any step whose mode isn't `driving` is dropped; a road over 1.6 times the straight line is flagged.
- [ ] **Step 3: Implement the fetch.** Sports sizes are typed in the seed with the official rules page as source. Landmarks with no
      Wikidata length get another source, never a guess. Roads: OSRM `route` with `steps=true`, 1 request a second, only pairs in the
      same region with a straight line of 40–600 km. Save after each batch so a stop can resume. Every row is written as `draft`.
- [ ] **Step 4: Run** `pnpm places:fetch` in the background, then `pnpm places:review`. Check 10 random rows by opening their sources.
- [ ] **Step 5: STOP.** Michael reads `docs/places.md`, flagged rows first. Set approved rows to `approved`, regenerate the page.
- [ ] **Step 6: Count test** in `buildComparisons.test.ts` on the approved data: at least 400 different comparison keys, and at least
      60 for each travel mode. If a mode falls short, report it to Michael; don't lower the number.

### Task 7: Distance facts for 1 song, 5 songs, whole playlist

**Files:**

- Modify: `server/src/quiz/arrange/{funMaths,candidates,assignDyk,arrange.utils,arrange.wording.consts}.ts`
- Modify: `server/src/consts/arrange.consts.ts`, `server/src/types/{arrange,quiz}.types.ts`, `server/src/config/templates.config.ts`
- Modify: `server/src/quiz/{buildQuiz,generateQuiz,fakeQuizDeps}.ts`, `server/src/app/startServer.ts`, `server/evals/cards/sampleCards.ts`
- Test: `funMaths.test.ts`, `assignDyk.test.ts`, `generateQuiz.test.ts`, `quizGuard.test.ts`

**Interfaces:**

- Consumes: `buildComparisons`, `findComparison`, `loadPlaces` (Task 5).
- Produces: `funMaths(cardTracks: QuizTrack[], ctx: ArrangeContext): DykCandidate[]`.
- `ArrangeContext` and `BuildQuizContext` gain `comparisons: Comparison[]` and `playlistLengthsSec: number[]`.
- `DykCandidate` gains `placeIds?: string[]`; `Shown` gains `places: Set<string>`.
- `DYK_KIND` gains `mathsFive`, `mathsPlaylist`. `TEMPLATES.anchors` gains `drivingKmPerHour: 100`.

- [ ] **Step 1: Failing tests**
  - No text matches `/\d s\b/`; seconds are written `274 seconds`.
  - Every distance text names a place, and its numbers agree within 10% (parse the text over 200 seeds).
  - No place appears twice in one quiz; at most one five-song and one whole-playlist fact per quiz.
  - Lengths `[200, 0, 240]` for the playlist → count 2, total 440 seconds. All zero → no fact.
  - Empty `comparisons` → `funMaths` returns `[]`, and the quiz still builds.
  - `generateQuiz` totals every matched song of a 40-song playlist, not only the 15 in the quiz; duplicates count once.
  - Driving text always contains `at 100 km/h`.
- [ ] **Step 2: Run** `pnpm --filter server exec vitest run src/quiz`. Expected: FAIL.
- [ ] **Step 3: Implement.** Per card: its own songs (one song → sound, two or more → walk), 5 random quiz songs and the whole
      playlist (random mode each), in shuffled order. Five-song and playlist facts name no song, so they touch nothing. Playlist
      lengths come from the track store by the playlist's matched ISRCs. `comparisons` is built once at startup.
- [ ] **Step 4: Wording**, exactly:
  - sound, 1 song: `While {label} plays ({seconds} seconds), sound travels about {km} km, {place}.`
  - walk, card songs: `Back to back, these {count} songs run {minutes} minutes. At walking pace that's about {km} km, {place}.`
  - 5 songs: `Pick 5 songs from this playlist and you get about {time} of music. ` + the mode line
  - playlist: `This whole playlist ({count} songs) runs about {time}. ` + the mode line
  - mode lines: `In that time sound travels about {km} km, {place}.` / `Drive at 100 km/h for that long and you cover about {km} km,
    {place}.` / `Walk for that long and you cover about {km} km, {place}.`
  - `{time}`: `20 minutes`, `3 hours`, `3 hours 10 minutes`. `{km}`: one decimal below 10, whole numbers above.
- [ ] **Step 5: Run** the task checks plus `pnpm test:int` (via `.superpowers/sdd/int.sh`). Expected: all pass.

### Task 8: Docs, sample, phase check

**Files:** `README.md`, `CLAUDE.md`

- [ ] **Step 1:** README: Wikidata (CC0) and OpenStreetMap contributors (ODbL) credits, `places:fetch` / `places:review`. CLAUDE.md:
      the `places/` folder and the two commands.
- [ ] **Step 2:** `pnpm cards:sample`. Read all 5 quizzes. Report format mix, distance facts and anything odd.
- [ ] **Step 3:** All checks and `pnpm eval:free`, then one whole-branch review by Opus.
- [ ] **Step 4:** Play a quiz with Michael in chat. Commit, push and PR only after he approves.
