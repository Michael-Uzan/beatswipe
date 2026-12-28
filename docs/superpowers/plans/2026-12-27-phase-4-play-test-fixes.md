# Phase 4 play-test fixes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** No absurd anchor cards, no empty playlist links, no did-you-know that repeats its own card; a guard test that proves it on a single-artist playlist.

**Spec:** `docs/superpowers/specs/2026-12-27-phase-4-play-test-fixes-design.md`

**Execution order:** Task 3 (guard) first, written red with one `it` per rule, so it proves it catches today's bugs; then Task 1 turns rules 1–2 green, Task 2 rules 3–4.

## Global Constraints

- Same branch `feat/phase-4-did-you-know-rework`. Stage by name; commit only after Michael's gate.
- Max 150 lines per source file, 300 per test; `.consts.ts` / `.utils.ts` / `.types.ts` suffixes; functions-only utils; blank line before `return`; no inline logic in returned objects; no magic numbers (config).
- Anchor facts and texts unchanged except the new `artist` field; regenerate `docs/anchors.md`.

### Task 1: Anchors in range, not about their own artist

**Files:** `server/src/templates/anchors/anchorChecks.ts`, `compareToAnchor.ts` (or a new `anchorRange.ts`), `server/src/schemas/anchor.schemas.ts` + `server/src/types/anchor.types.ts` (optional `artist`), `server/src/config/anchors/legends.json`, `docs/anchors.md`, tests beside them.

- [ ] Failing tests: `an anchor outside the playlist's range of that measure makes no card` (piano 88 vs minutes 3–6 → none; 35,000-year span vs gaps 0–18 → none; 1989 vs years 2006–2024 → none) · `an anchor inside the range still makes cards` · `a range anchor makes cards only when its range overlaps the playlist's` · `an anchor about the card song's own artist makes no card` (taylorSwiftBorn on Taylor Swift songs) · schema accepts optional `artist`.
- [ ] Implement: range per measure unit = min–max of all `measuresOf` values of that unit; check before building any finding (swipe/single/multi). Add `artist` to the 4 anchors. `pnpm test && pnpm typecheck && pnpm lint && pnpm knip` PASS. Regenerate `docs/anchors.md`.

### Task 2: Rare links, no echo

**Files:** `server/src/quiz/arrange/playlistLinks.ts`, `assignDyk.ts`, `pickClue.ts`, `spoilers.ts`, `server/src/config/templates.config.ts` (`arrange.linkMaxShare: 0.2`, `arrange.linkMinCount: 2`), tests beside them.

- [ ] Failing tests: `a link on a value most of the playlist shares is not offered` (all-one-artist → no same-artist link; album with 5 of 15 songs → no album link) · `a link on a rare value is still offered` · `a did-you-know never repeats its own card's fact` (sameAlbum card never gets that album link; year card never gets a wiki sentence with a year) · `the clue still may touch the payoff's facts`.
- [ ] Implement: link only when tracks sharing the value ≤ `max(linkMinCount, floor(linkMaxShare × playlist size))`. Spoiler check for a card's own did-you-know includes its own facts (host scoring in pickClue too); clue keeps its payoff-only exemption. Full checks PASS.

### Task 3: Guard test — single-artist playlist

**Files:** `server/src/quiz/guard.fixtures.ts`, `server/src/quiz/quizGuard.test.ts` (+ small exported helpers if needed).

- [ ] Fixture: ≥ 15 tracks, one artist "Taylor Swift", years 2006–2024, 3+ albums with 3+ songs each, keys/chorus/wiki on some tracks, real approved anchors (`loadAnchors({ approvedOnly: true })`).
- [ ] Test: `buildQuiz` for 50 seeds; for every card assert (via findings/facts, not text where possible): rule 1 (anchor value in the playlist's range of the measure), rule 2 (no anchor with `artist` on its own artist's songs), rule 3 (no link on a common value — e.g. no did-you-know naming the artist as "behind both"), rule 4 (did-you-know touches none of its own card's facts; explanation ≠ did-you-know restated). One `it` per rule; each must FAIL on today's code (record the violation examples in the report) and PASS after Tasks 1–2.
- [ ] After Task 2: full checks incl. `sh .superpowers/sdd/int.sh` PASS. STOP — Michael plays again.
