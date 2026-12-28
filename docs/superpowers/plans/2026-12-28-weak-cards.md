# Weak cards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The chorus word, parent and siblings cards make you think, and every answer can be proven from stored data.

**Architecture:** `wordListMention` becomes a swipe-only check that blanks a listed word and asks its kind. The two
age checks get a lower and an upper limit on false gaps, applied before pairs are capped.

**Tech Stack:** TypeScript (strict, ESM), Vitest. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-28-weak-cards-design.md`

## Global Constraints

- Branch `fix/weak-cards`. Implementers make no git writes; the reviewer (Opus) stages by name. Never touch `quiz.json`.
- Max 150 lines per source file, 300 per test. Braces always, blank line before every `return`, no inline logic in
  returned objects, `function` declarations, no single-letter names, sparse comments (non-obvious why only).
- Tuning values in `config/*.config.ts`, fixed sets in `consts/*.consts.ts`.
- Invented lyrics only in tests and fixtures: the repo is public.
- TDD: failing test first, run it, record RED.
- Checks after each task: `pnpm test && pnpm lint && pnpm typecheck && pnpm knip && pnpm format:check` (format may
  flag only untracked `quiz.json`). Never repo-wide `pnpm format`.

## Review Focus

- Hidden word sung twice, or with punctuation or capitals ("Hands, hands"): every copy is blanked (Task 1).
- Hidden word in the title in another case ("RED" / "red"): skipped (Task 1).
- Chorus with words from two lists: a false card never names the hidden word's own list (Task 1).
- Big playlist where few pairs fit the narrower gaps: fitting pairs are still found (Task 2).

---

### Task 1: Chorus word card hides the word (rules 1, 2)

**Files:**

- Modify: `server/src/templates/checks/chorusWordChecks.ts`, `server/src/templates/wording/lyrics.wording.consts.ts`
- Modify: `server/src/consts/lyrics.consts.ts` (drop `one` from numbers; delete `NO_MATCHES`)
- Modify: `server/src/config/templates.config.ts` (delete `lyrics.multiCorrect`)
- Test: `server/src/templates/checks/chorusWordChecks.test.ts`; fixtures only if a list word is missing

**Interfaces:**

- Consumes: `blankLines(lines, word)`, `chorusWords(lines)`, `lyricFinding(...)`, `ctx.rng.pick`.
- Produces: `wordListMention(ctx: CheckContext): Finding[]`, swipes only, slots `{ track, blanked, word, list }`.

- [ ] **Step 1: Replace the tests** with these (use `quizTrack(n, { title, chorus })` for custom choruses):
  - `hides a listed word and asks its kind`: `redDoor` over seeds `s0`–`s19` gives only findings where
    `slots.word` is `red` or `hands`; for a true one `slots.list` is that word's own label, for a false one it is
    another list's label. Each hidden word gives exactly one true and one false finding.
  - `the hidden word never shows in the prompt`: chorus `['Hands, hands across the bay', 'HANDS upon the rail']` →
    `chorusWords([slots.blanked])` does not contain `hands`, and `slots.blanked` has 3 blanks.
  - `a word from the title is never hidden`: title `RED Door`, `redDoor` chorus → no finding has `slots.word` `red`;
    `hands` findings remain.
  - `no listed word, no card`: `gardenWall` → `[]`.
  - `"one" is not a number card`: chorus `["You're the one I waited for"]` → `[]`.
  - `never a multi card`: `tenWords`, `sunday`, `redDoor`, `gardenWall`, `thunderSea` → every format is swipe.
- [ ] **Step 2: Run** `pnpm --filter server exec vitest run src/templates/checks/chorusWordChecks.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** For each choral track, each distinct listed word not in the words of `track.title`
      (compare with `chorusWords([track.title])`): one true finding with its own list label, one false finding with
      `ctx.rng.pick` of the other lists' labels. Remove the multi branch and its helpers.
- [ ] **Step 4: Wording.** Delete `wordListMention.multi`. Swipe copy, exactly:
  - `One word is hidden in this chorus of {track}: "{blanked}". Is it {list}?`
  - `{Track}, with one word hidden: "{blanked}". The hidden word is {list}.`
  - explanation: `The hidden word is "{word}".`
- [ ] **Step 5: Run** the task checks. Expected: all pass, including `allWording.test.ts` (it needs the render fixture
      to reach `wordListMention`; if it doesn't, add a listed word to an invented chorus there).

### Task 2: Close gaps only for parent and siblings (rules 3, 4)

**Files:**

- Modify: `server/src/config/templates.config.ts`, `server/src/templates/checks/releaseAgeChecks.ts`
- Test: `server/src/templates/checks/releaseAgeChecks.test.ts`, `server/src/quiz/quizGuard.test.ts`

**Interfaces:**

- Produces config: `parentGap: { trueFrom: 23, falseFrom: 14, falseUpTo: 20 }`,
  `siblingsGap: { trueUpTo: 3, falseFrom: 6, falseUpTo: 12 }`.

- [ ] **Step 1: Failing tests**, `it.each` over the gap between two songs (older one from 1980):
  - parent truth: 0 → none, 13 → none, 14 → false, 20 → false, 21 → none, 22 → none, 23 → true, 40 → true.
  - siblings truth: 0 → true, 3 → true, 4 → none, 5 → none, 6 → false, 12 → false, 13 → none, 40 → none.
  - `fitting pairs are found in a big playlist`: 40 songs from 2000 plus one from 1970, seeds `s0`–`s19` → every seed
    gives at least one true parent finding.
  - Guard rule 15 in `quizGuard.test.ts`, `parent and siblings cards are false only on a close gap`: for each false
    swipe of those checks, the gap between its two `GUARD_TRACKS` years lies within the config's false range.
  - Delete the old `parent gap of 19 gives no card` test: 19 is now a false card.
- [ ] **Step 2: Run** both test files. Expected: the gap and big-playlist tests FAIL.
- [ ] **Step 3: Implement.** Pick pairs per check with `pairsWhere(dated, keep, ctx.rng)`, where `keep` is "this gap
      has a truth for this check", so the cap of `maxPairsPerCheck` counts only usable pairs. Slots and wording stay.
      Remove `samplePairs` only if knip reports it unused.
- [ ] **Step 4: Run** the task checks. Expected: all pass, guard rules 1–15 and the clue rate green.

### Task 2b: True/false balance for parent and siblings (rule 5)

**Files:** `server/src/templates/checks/releaseAgeChecks.ts`, `releaseAgeChecks.test.ts`

- [ ] **Step 1: Failing tests.**
  - `parent and siblings offer as many true cards as false`: years 1970, 1972, 1980, 1981, 1988, 1995, 2003, 2010,
    seeds `s0`–`s19` → for each of the two checks, true count equals false count, is above 0, and true + false is at
    most `TEMPLATES.maxPairsPerCheck`.
  - `no parent or siblings card when only one answer is possible`: years 2000, 2001, 2002 → `[]`; 1970, 2000 → `[]`.
  - Gap tables: a lone pair now gives no card, so add companion songs that supply both answers (parent: 1900, 1915,
    1930; siblings: 1900, 1902, 1908), and collect the truths seen for tracks 1 and 2 over seeds `s0`–`s19`:
    expected `[]`, `[true]` or `[false]`. Gap values and answers stay as they are.
  - Big playlist: 40 songs from 2000, one from 1970, one from 1984 → every seed has a true and a false parent card.
  - Older-song-first test: same expectation, with companions added.
- [ ] **Step 2: Run**, record RED.
- [ ] **Step 3: Implement** in `gapFindings`: sample true pairs and false pairs separately with `pairsWhere`, keep the
      first `min(true, false, floor(maxPairsPerCheck / 2))` of each.
- [ ] **Step 4: Run** the task checks. Expected: all pass, guard and clue rate green.

**Review round 1 (after the proof run showed 38 True / 0 False on a playlist with one old song):**

- [ ] Failing tests: `no siblings card when one song makes every false pair`: years 2000, 2011, 2011, 2012, 2015, 2015,
      2016 over `s0`–`s19` → no siblings findings. `no parent card when one song makes every true pair`: years 1970,
      1984, 1985, 2000, 2001, 2002 → no parent findings.
- [ ] A side counts only when no single song is in all of its pairs (one pair alone never counts). Otherwise the check
      returns `[]`.
- [ ] Existing tests keep their gap values and answers; double the companions so both sides count (parent: 1900, 1901,
      1915, 1916, 1930, 1931; siblings: 1900, 1902, 1908, 1910). Big playlist: 40 from 2000, two from 1970, two from 1984.
- [ ] Move the parent/siblings code and its tests to `server/src/templates/checks/ageGapChecks.ts` and
      `ageGapChecks.test.ts`: `releaseAgeChecks.ts` must be at most 150 lines. Update `allChecks.ts`.

### Task 3: Proof (reviewer, not a subagent)

- [ ] `pnpm cards:sample`, compare with the "before" run: every quiz still has 10 cards; read each parent and
      siblings card.
- [ ] Generate live quizzes on a playlist with lyrics until a chorus word card shows; read its prompt and reveal.
- [ ] `sh .superpowers/sdd/int.sh`. Expected: 17 pass.
- [ ] Mark the changed `wordListMention`, `parent` and `siblings` rows in the phase 4 card catalog spec; check README.
- [ ] Whole-branch review, then stage by name and stop for Michael's approval before commit, push and PR.
