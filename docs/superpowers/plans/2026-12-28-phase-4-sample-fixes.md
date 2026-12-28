# Phase 4 sample fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every template card is true in real life and its reveal explains itself, per the first `cards:sample` read.

**Architecture:** Data fixes at the edge (`toQuizTrack`, check inputs), card-mix fixes in the picker and the
arranger, wording fixes in the wording tables and `formatKey`. Each rule that can be checked by code gets a
`quizGuard.test.ts` rule over the 50 seeds.

**Tech Stack:** TypeScript (strict, ESM), Vitest. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-28-phase-4-sample-fixes-design.md` (rule numbers below are the spec's).

## Global Constraints

- Branch `feat/phase-4-did-you-know-rework`. Implementers make no git writes; the reviewer (Opus) stages by name.
- Max 150 lines per source file, 300 per test. Braces always, blank line before every `return`, no inline logic
  in returned objects, `function` declarations, no single-letter names, sparse comments (non-obvious why only).
- Tuning values in `config/*.config.ts`, fixed sets in `consts/*.consts.ts`, types in `types/*.types.ts`.
- TDD: failing test first, run it, record RED.
- Cards name songs by `track.label` (short quoted title); artist only on duplicate titles, and (rule 11) on anchors
  with an `artist`.
- Full checks after each task: `pnpm test && sh .superpowers/sdd/int.sh && pnpm lint && pnpm typecheck && pnpm knip && pnpm format:check`
  (format may flag only untracked `quiz.json`). Never repo-wide `pnpm format`.
- Guard rules so far are 1–9; this plan adds rules 10–14 in `server/src/quiz/quizGuard.test.ts`.

## Review Focus

- A reissue tag inside a real song title ("Live Your Life", "Love Version 2") must not null the year: match tags
  only inside brackets or after ` - ` (Task 1 test).
- A `basedOn` name that differs from the song only by brackets/feat ("Crazy In Love (feat. JAŸ-Z)") counts as the
  song itself (Task 2 test).
- A key with a flat spelling must still work in Camelot/relative-key maths: display-only change (Task 4 test).
- A shared-writer pair where the singer is NOT among the shared writers keeps the plain wording (Task 4 test).
- A quiz with too few families must still fill 10 cards or mark `partial`, never throw (Task 3 test).

---

### Task 1: Reissue years and popularity (rules 1, 4)

**Files:**
- Modify: `server/src/config/templates.config.ts` (add `reissueTags`)
- Create: `server/src/templates/reissue.ts`, `server/src/templates/reissue.test.ts`
- Modify: `server/src/templates/toQuizTrack.ts:49`, `server/src/templates/checks/statsChecks.ts:13-15` (`rankedTracks`)
- Modify: `server/src/quiz/guard.fixtures.ts` (add one reissue track), `server/src/quiz/quizGuard.test.ts` (rule 10)

**Interfaces:**
- Produces: `isReissueTagged(title: string, album: string): boolean` in `server/src/templates/reissue.ts`.

- [ ] **Step 1: Failing tests** in `reissue.test.ts`:
  - `a bracketed version tag marks a reissue`: `isReissueTagged('My Immortal (Band Version)', 'Fallen')` → true;
    `isReissueTagged('Bring Me to Life (Synthesis)', 'Synthesis')` → true;
    `isReissueTagged('Zombie', 'No Need to Argue (Deluxe Edition)')` → true; `('Song - 2011 Remaster', 'X')` → true.
  - `a tag word inside the real title is not a reissue`: `isReissueTagged('Live Your Life', 'Paper Trail')` → false.
  - In `toQuizTrack` tests: `a reissue without a MusicBrainz date has no card year` (record with title
    "(Band Version)", trusted Deezer year 2026, musicbrainz not found → `year` null) and `a reissue with a
    MusicBrainz first release keeps its year` (musicbrainz found, firstReleaseDate '2003-03-04' → year kept).
  - In statsChecks tests: `a re-recording is never the deep cut` (lowest rank track titled "X (Synthesis)" → no
    hiddenGem/mostPopular finding names it).
  - Guard rule 10: `no card uses the year of a reissue without a MusicBrainz date` — add to `guard.fixtures.ts`
    one track `'Love Story (Band Version)'`, album `'Fearless'`, year 2026, writers null; assert no finding with a
    year fact touches it. (Guard tracks are built as QuizTracks, so apply the rule through the same
    `labelTracks`/`toQuizTrack` path the guard uses, or build that track via `toQuizTrack` from a record.)
- [ ] **Step 2:** Run, record RED.
- [ ] **Step 3: Implement.** `reissueTags` in config: `['version', 'remaster', 'remastered', 're-record',
  're-recorded', 'anniversary', 'deluxe', 'live', 'synthesis', 'radio edit', 'edit', 'mono', 'stereo']`. Tags match
  case-insensitive, as whole words, only inside `(...)`/`[...]` or after ` - `, in the title or the album. In
  `toQuizTrack`: year = trusted year, except null when `isReissueTagged(title, album)` and
  `musicbrainz?.firstReleaseDate` is null. In `rankedTracks`: also drop reissue-tagged tracks.
  Note: "radio edit" stays out of the year rule only if MusicBrainz confirms; same rule, no special case.
- [ ] **Step 4:** Tests green, full checks green.

### Task 2: "Based on" options, drop title track (rules 2, 3)

**Files:**
- Modify: `server/src/templates/checks/coverChecks.ts:84-123` (`otherTitles`, `basedOn`)
- Modify: `server/src/templates/checks/albumChecks.ts` (remove `titleTrack`), `server/src/templates/checks/allChecks.ts`,
  `server/src/consts/templates.consts.ts` (remove `CHECK_ID.titleTrack`), its wording entry, and any test/fixture
  that names it (knip must stay clean)
- Modify: `server/src/quiz/guard.fixtures.ts`, `server/src/quiz/quizGuard.test.ts` (rule 11)
- Test: `server/src/templates/checks/coverChecks.test.ts`

**Interfaces:**
- Consumes: `baseTitle` (albumChecks) or `normalizeForCompare` + `FEAT_GROUP_PATTERN` for "same song" compare.
- Produces: `quotedTitle(name: string): string` → `"Name"` with feat/brackets stripped, in `checks.utils.ts`.

- [ ] **Step 1: Failing tests:**
  - `a based-on card never offers the song itself`: track `'Bitter Sweet Symphony (Radio Edit)'`, basedOn
    `['The Last Time']`, playlist also holds it → no option label equals `"Bitter Sweet Symphony"` (any version).
  - `based-on options are short quoted titles`: track `'Crazy In Love (feat. JAŸ-Z)'` basedOn
    `['Are You My Woman? (Tell Me So)']` → correct option `"Are You My Woman?"`, every option matches `/^".+"$/`
    and contains no `feat.`.
  - `no title-track card exists` → `CHECK_ID` has no `titleTrack` (type-level: remove; test asserts no finding
    with checkId `'titleTrack'` from ALL checks on the rich fixture).
  - Guard rule 11: `a based-on card never offers its own song`, over the 50 seeds; add a guard track whose
    `basedOn` names another version of a playlist song.
- [ ] **Step 2:** Run, record RED.
- [ ] **Step 3: Implement.** Wrong pool excludes any title whose base title equals the card song's base title.
  All options (correct and wrong) go through `quotedTitle`. Swipe slots `{original}` too. Drop titleTrack end to end.
- [ ] **Step 4:** Tests green, full checks green.

### Task 3: One per family, links don't repeat answers (rules 5, 6)

**Files:**
- Modify: `server/src/config/templates.config.ts` (add `checkFamilies`), `server/src/templates/pick/pickRules.ts`
  (`keepsHardRules`)
- Modify: `server/src/quiz/arrange/playlistLinks.ts` or `assignDyk.ts` (wherever links are filtered per quiz)
- Modify: `server/src/quiz/quizGuard.test.ts` (rules 12, 13)
- Test: `server/src/templates/pick/pickRules.test.ts`, `server/src/quiz/arrange/playlistLinks.test.ts`

**Interfaces:**
- Produces: `TEMPLATES.checkFamilies: Partial<Record<CheckId, string>>` (unlisted ids are their own family).

- [ ] **Step 1: Failing tests:**
  - `two DJ cards never share a quiz`: picked has a `djMix` finding → a `dancefloorStops` finding is refused.
  - `a quiz short on families ends partial, not stuck`: findings all from one family → result `partial: true`.
  - `a link never names two songs another card already paired`: card A is `sharedWriter` on tracks 3+4, card B's
    link candidate is "same artist" on 3+4 → not chosen for B.
  - Guard rule 12 `at most one card per family` and rule 13 `no link names a pair another card shows together`.
- [ ] **Step 2:** Run, record RED.
- [ ] **Step 3: Implement.** Families: `djMix`, `dancefloorStops` → `'djMix'`; `parent`, `siblings` → `'age'`;
  `oldest`, `newest` → `'yearExtreme'`; `longest`, `shortest` → `'lengthExtreme'`; `mostPopular`, `hiddenGem` →
  `'rank'`. Hard rule (never relaxed): one card per family. Link rule: a link whose track set is contained in
  another card's `trackNumbers` (another card shows those songs together) is not a candidate for this quiz.
- [ ] **Step 4:** Tests green; guard clue rate (rule 7) still ≥ 0.8 — report it. Full checks green.

### Task 4: Reveal wording (rules 7, 8, 9, 10, 11)

**Files:**
- Modify: `server/src/quiz/arrange/funMaths.ts`, `server/src/quiz/arrange/arrange.wording.consts.ts` (`sound`, `walk`)
- Modify: `server/src/templates/wording/theory.wording.consts.ts` (`tuningNote.explanation`)
- Modify: `server/src/consts/musicKey.consts.ts` (add `KEY_SPELLING`), `server/src/utils/musicKey.utils.ts:17-19` (`formatKey`)
- Modify: `server/src/templates/checks/creditChecks.ts:90-157` (`sharedWriter`), `server/src/templates/wording/credits.wording.consts.ts`
- Create: `withArtistLabels(tracks: QuizTrack[]): QuizTrack[]` in `server/src/templates/labelTracks.ts`; use it in
  the anchor checks for an anchor with `artist` before measures are built
- Modify: `server/src/quiz/quizGuard.test.ts` (rule 14)

**Interfaces:**
- Produces: `KEY_SPELLING: Record<KeyMode, Record<PitchClass, string>>`; `formatKey(key)` returns the spelled name.
- Produces: `withArtistLabels` → each `label` becomes `"Title" by Artist` (main artist, `splitArtistCredit[0]`).

- [ ] **Step 1: Failing tests (exact text):**
  - `the sound fact shows its sum`: 235 s track `"Angel"` → `"Angel" runs 3:55 (235 s). Sound moves 343 m/s, so
    343 × 235 ≈ 80.6 km.` (one phrasing is enough; keep a second with the same numbers).
  - `the walk fact shows its sum`: 3 songs, 600 s → `Back to back, these 3 songs run 10 minutes. At 5 km/h that's
    5 × 10 ÷ 60 ≈ 0.8 km of walking.` with pace from `TEMPLATES.anchors.walkingKmPerHour` (use its real value).
  - `the tuning-note reveal says why A 440 matters`: explanation ends `Orchestras tune to A (440 Hz) so every
    instrument plays in tune together.`
  - `keys are spelled like musicians write them`: `formatKey({tonic:'A#',mode:'minor'})` → `Bb minor`;
    `('A#', major)` → `Bb major`; `('C#', major)` → `Db major`; `('C#', minor)` → `C# minor`;
    `('D#', minor)` → `Eb minor`; `('G#', major)` → `Ab major`; `('F#', major)` → `F# major`.
    And `flat spelling leaves key maths alone`: Camelot / relative-key results unchanged for 'A#'.
  - `the shared-writer reveal names every shared writer, singer first`: writers both
    `['Max Martin','Shellback','Taylor Swift']`, artist Taylor Swift → `Taylor Swift wrote both, with Max Martin and
    Shellback.`; no singer among them, one shared → `Max Martin is credited on both.`
  - `a person anchor names each song's artist`: anchor `taylorSwiftBorn` vs track "Love Again" by Mira → card text
    contains `"Love Again" by Mira`; a non-person anchor card keeps `"Love Again"` only.
  - Guard rule 14: `no card text shows a sharp spelling musicians avoid` — no `A# `, `D# major`, `G# major`,
    `C# major` or `D# minor` in any card text, option or reveal over the 50 seeds.
- [ ] **Step 2:** Run, record RED.
- [ ] **Step 3: Implement.** Spellings per the spec, rule 9: major C, Db, D, Eb, E, F, F#, G, Ab, A, Bb, B; minor C,
  C#, D, Eb, E, F, F#, G, G#, A, Bb, B. `formatKey` is display only; nothing that compares keys calls it (check).
  Duration shown as m:ss. Shared writers: all shared names, singer first when the singer is one of them, joined
  "A, B and C".
- [ ] **Step 4:** Tests green, full checks green.

### Task 5: Sample shows explanations, DJ rule spelled out, re-record (rule 12 + fixture)

**Files:**
- Modify: `server/evals/cards/formatQuiz.ts` (add `Explanation:` line), `server/evals/cards/sampleCards.test.ts`
- Modify: `server/src/templates/wording/theory.wording.consts.ts` (`djMix.explanation`) and its slot fill

- [ ] **Step 1: Failing tests:** `sample output shows the explanation for every card` (every card block has a
  non-empty `Explanation:` line) · `the DJ-mix reveal states the blend rule`: explanation ends
  `Smooth blend: tempos within {pct}% and keys next to each other on the Camelot wheel.` with pct =
  `TEMPLATES.<…>.djMixSmoothPct` (3).
- [ ] **Step 2:** Run, record RED. **Step 3:** Implement. **Step 4:** Tests green, full checks green.
- [ ] **Step 5 (Michael):** re-record the fixture, `pnpm --filter server eval:record-enriched` (~15 min, live).
- [ ] **Step 6:** `pnpm cards:sample` → reviewer checks spec items 1–12 on the output, then Michael reads it.
  Stage the fixture. Back to parent Task 16.

### Task 6: Years need MusicBrainz, singular year, birth-year labels, record fixture (spec addendum 13–16)

**Files:**
- Modify: `server/src/templates/toQuizTrack.ts`, `server/src/templates/reissue.ts` (+ test), `server/src/config/templates.config.ts`
  (add `RERECORD_TAGS`), `server/src/templates/toQuizTrack.test.ts`
- Modify: wording with "{age} years old" (grep `years old` in `server/src/templates/wording/`) and its slot fill
- Modify: `server/src/templates/anchors/measuresOf.ts` (`measuresFor`), `server/src/templates/anchors/anchorChecks.test.ts`
- Modify: `server/evals/cards/recordEnriched.ts`, `cards.types.ts`, `chorusTextIn.ts`, `sampleCards.ts`, `sampleCards.test.ts`
- Modify: `server/src/quiz/quizGuard.test.ts` (rule 10 now: no year fact on a track without a MusicBrainz date)

**Interfaces:**
- Produces: `isReRecording(title: string, album: string): boolean` in `reissue.ts` (same zone rule as `isReissueTagged`).
- Produces: `EnrichedFixture = { playlists: { playlistId: string; records: TrackRecord[] }[] }` — records in quiz order;
  `sampleCards` maps `records.map((record, index) => toQuizTrack(record, index + 1))`.

- [ ] **Step 1: Failing tests:**
  - `a Deezer-only year never reaches a card`: trusted Deezer 2019, musicbrainz not found, plain title "Angel" → `year` null.
  - `a MusicBrainz first release gives the card year`: firstReleaseDate '2000-08-08', trusted → year 2000.
  - `a re-recording has no card year even with MusicBrainz`: "Bring Me to Life (Synthesis)", MB '2017-11-10' → null;
    `"Love Story (Taylor's Version)"` → null.
  - `one year is singular`: age 1 → text contains `about 1 year old`; age 7 → `about 7 years old`.
  - `only a birth-year anchor names the artist`: `taylorSwiftBorn` card contains `"Love Again" by Mira`; a
    `stairwayLength` card on the same tracks contains no ` by `.
  - `the recorded fixture holds no lyrics`: a fixture record with `enrichment.lyrics` set fails the check; the
    check runs on the real file when it exists (`it.skipIf`).
  - Guard rule 10 updated: guard tracks without a MusicBrainz date (build the reissue track and one plain
    Deezer-only track via `toQuizTrack`) never touch a year fact.
- [ ] **Step 2:** Run, record RED.
- [ ] **Step 3: Implement.** `year` = trusted year when `musicbrainz?.firstReleaseDate` is set and not
  `isReRecording`; else null. `RERECORD_TAGS`: `['re-record', 're-recorded', 'synthesis', "taylor's version"]`
  (straight and curly apostrophe). `isReissueTagged` stays for rank cards (rule 4). Fixture: delete
  `enrichment.lyrics` from each saved record; `chorusTextIn` becomes a "no lyrics" check over records.
- [ ] **Step 4:** Tests green, full checks green. The current fixture file is the old shape: `cards:sample` must
  fail with the "run eval:record-enriched" message on an old-shape file (detect `tracks` vs `records`), not crash.
- [ ] **Step 5 (Michael):** re-record once more. **Step 6:** `pnpm cards:sample` → reviewer checks rules 1–16,
  Michael reads, stage the fixture.

### Task 7: Three leftovers from the third sample (Michael approved 2026-12-28)

**Files:** `server/src/quiz/arrange/playlistLinks.ts` / `candidates.ts` / `arrangeQuiz.ts` (link pairs), the drinking-age
wording + `releaseAgeChecks.ts`, the hiddenGem / mostPopular swipe explanation (`stats.wording.consts.ts`, `statsChecks.ts`),
`server/src/quiz/quizGuard.test.ts` (rule 13 widened), tests next to each.

- [ ] **Step 1: Failing tests:**
  - `a link never names the pair its own card asks about`: shared-writer card on tracks 3+4 → its own "same artist"
    link on 3+4 is not a candidate. Guard rule 13 widened to include the card's own tracks.
  - `a song from this year came out this year`: age 0 → explanation says `came out this year`, never `0 years old`.
  - `a true hidden-gem reveal doesn't repeat its own number`: true swipe → explanation `Deezer rank (higher = more
    popular): "Eyeball" 29,970, the lowest here.`; false swipe keeps `…, the lowest 568,030.` Same for mostPopular
    (`the highest here`).
- [ ] **Step 2:** RED. **Step 3:** Implement. **Step 4:** Tests green, full checks green, `pnpm cards:sample` runs.
