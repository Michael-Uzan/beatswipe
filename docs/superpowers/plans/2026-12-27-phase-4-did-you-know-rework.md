# Phase 4 rework — connected did-you-know, clue + payoff, fair cards — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every did-you-know is connected to its card or absent, one clue per quiz plants a hint for card 10, counting cards are gone, and cards state the outside facts they need.

**Architecture:** `renderCard` stops choosing did-you-know (sets `null`). A new arrange step (`server/src/quiz/arrange/`) runs after `pickCards` + `renderCards`: it orders the cards, picks the payoff (last) and the clue host (index 2–4), and assigns each card's did-you-know from ranked candidates with a structural spoiler check against every card's facts (`CardFact` = track × fact key). The arrange step works on `ArrangeItem`s, so phase 5 AI cards plug in with `finding: null`.

**Tech Stack:** TypeScript strict ESM, Zod 4, Vitest, existing `server/src/templates/` engine.

**Spec:** `docs/superpowers/specs/2026-12-27-phase-4-did-you-know-rework-design.md` (updates `docs/superpowers/specs/2026-12-22-phase-4-card-catalog-design.md` §13).

## Global Constraints

- Branch `feat/phase-4-did-you-know-rework` from `origin/main` **after PR #9 merges**. Stage by name; commit only after Michael's gate.
- Max 150 lines per source file, 300 per test; `.consts.ts` / `.utils.ts` / `.types.ts` suffixes; functions-only utils; blank line before `return`; no inline logic in returned objects.
- "Never force a did-you-know": `didYouKnow: null` is valid; no random library fallback.
- Did-you-know texts name their subject; never start with `It`, `Its`, `Those`, `These`, `This`, `They`, `Despite its`.
- A did-you-know may not reveal any card's answer in the quiz, except the planted clue, and the clue must narrow, never answer.
- Card text states any outside knowledge it needs (Taylor Swift pattern).
- Chorus quotes only (no verse), ≤ 2 lines / 25 words as stored today.
- **Hard stop before phase 5.** After this plan + plan Tasks 15–16, Michael plays and reviews; no phase 5 work without his go.

## Review Focus

1. **Partial quiz** (fewer than 10 cards, or ≤ 3) → payoff is the last card that exists; no clue when no host index 2–4 exists; never a crash. → Task 6 test `a 3-card quiz gets no clue and does not crash`.
2. **Two cards on the same song + fact** (an oldest card and a decade card both about "Wasted Years"' year) → neither did-you-know may mention that year. → Task 6 test `a year fact never appears as did-you-know while a year card about that song is in the quiz`.
3. **Clue host already has a strong fact** (anchor or Wikipedia) → the clue goes elsewhere or not at all; tier 1–2 is never replaced. → Task 6 test `the clue never replaces an anchor or wikipedia fact`.
4. **Clue that decides the answer** (key clue when only one option is minor) → rejected by the narrowing check, next payoff candidate tried. → Task 5 test `a clue that leaves one option standing is rejected`.
5. **Wikipedia sentence with no subject** ("Despite its length, it spent nine weeks at No. 1…") → label put in front when it starts with "It"/"The song"/"The single", else skipped. → Task 4 test `a sentence with no song name is never shown bare`.

---

### Task 1: Contract — nullable did-you-know, facts as data

**Files:**
- Modify: `shared/src/schemas/quiz.schemas.ts` (`revealSchema.didYouKnow` → `.nullable()`), `shared/src/schemas/quiz.schemas.test.ts`
- Modify: `server/src/consts/templates.consts.ts` (`FACT_KEY` += `key`, `length`, `chorus`, `rank`), `server/src/types/templates.types.ts`
- Create: `server/src/consts/cardFacts.consts.ts` (`CHECK_FACTS: Record<CheckId, readonly FactKey[]>`), `server/src/templates/factsOf.ts`
- Modify: `server/src/templates/render/renderCard.ts` (did-you-know → `null`; `renderCards` drops `seenFacts`), `RenderContext` loses `seenFacts`
- Test: `server/src/templates/factsOf.test.ts`, `server/src/templates/render/renderCard.test.ts`

**Interfaces:**
- Produces: `interface CardFact { trackNumber: number; key: FactKey }` · `factsOf(finding: Finding): CardFact[]` = `finding.trackNumbers × (CHECK_FACTS[checkId] ∪ finding.usedFacts)`; anchor findings add the fact key of their song measure (`length` for seconds/wholeMinutes, `year` for year/span, `tempo` for BPM, `writers`) · `sameFact(a: CardFact, b: CardFact): boolean` · `StoredCard.reveal.didYouKnow: DidYouKnow | null`.

- [ ] **Step 1: Failing tests:** `revealSchema accepts a null didYouKnow` · `every song check id has at least one fact` (iterate `CHECK_ID`, minus removed ids from Task 2 once removed) · `factsOf crosses every track with every fact` (oldest over tracks [1,2] → 2 × year) · `an anchor finding on song length declares length` · `renderCard leaves didYouKnow null`.
- [ ] **Step 2:** `pnpm test` → FAIL. Implement. `pnpm test && pnpm typecheck` → PASS (summary/answer tests already pass through `reveal` untouched). Stage.

### Task 2: Fair cards — drop counting, state outside knowledge

**Files:**
- Modify: `server/src/templates/checks/chorusWordChecks.ts` (remove `fewWords`, `mostLove`; keep `wordListMention`), `server/src/templates/checks/allChecks.ts`, `server/src/consts/templates.consts.ts` (`CHECK_ID`), `server/src/config/templates.config.ts` (`lyrics.fewWords*`, `countedWord*`), `server/src/consts/anchor.consts.ts` (`MEASURE_UNIT.chorusWords`), `server/src/templates/anchors/measureSpecs.consts.ts`, `server/src/templates/anchors/measuresOf.ts`, wording files that reference removed ids/unit, `server/src/templates/render/cardSlots.ts`
- Modify: `server/src/templates/wording/release.wording.consts.ts` (`generation`, `ageAnchorLegal`, `parent`, `siblings`), `server/src/templates/wording/theory.wording.consts.ts` (`runTempo`, `cprTempo`, `houseTempo`) — only where the threshold is missing
- Test: `server/src/templates/wording/allWording.test.ts`, `server/src/templates/checks/chorusWordChecks.test.ts`, `server/src/templates/anchors/measuresOf.test.ts`

**Interfaces:**
- Produces: `CHECK_ID` without `fewWords`, `mostLove`; `MEASURE_UNIT` without `chorusWords`.

- [ ] **Step 1: Failing tests:** `no check counts chorus words` (`SONG_CHECKS` + `ANCHOR_CHECKS` on `RICH_TRACKS` produce no finding with checkId `fewWords`/`mostLove` and no slot `unit` = chorus words) · `every generation prompt states the birth years` (each `generation` prompt contains `{generationYears}`) · `threshold cards state their threshold` — table test: `ageAnchorLegal` prompts contain `{age}`, `runTempo`/`cprTempo`/`houseTempo` prompts contain their BPM slot, `parent`/`siblings` prompts contain their gap slot (use the slot names Task 11 of the parent plan added; add a slot where none exists).
- [ ] **Step 2:** FAIL → implement (delete dead code, knip clean) → `pnpm test && pnpm knip` PASS. Stage.

### Task 3: Library texts self-contained — STOP for Michael

**Files:**
- Modify: `server/src/config/anchors/*.json` (all 17 `didYouKnow` rewritten, facts unchanged), `server/src/schemas/anchor.schemas.ts` (refine: `didYouKnow` must not match `NO_SUBJECT_START`), `server/src/consts/didYouKnow.consts.ts` (`NO_SUBJECT_START = /^(It|Its|Those|These|This|They|Despite its)\b/`), `docs/anchors.md` (regenerate: `pnpm --filter server anchors:review`)
- Test: `server/src/config/anchors/loadAnchors.test.ts`

- [ ] **Step 1: Failing test** `a library did-you-know must name its subject` (schema rejects `"Those 88 keys run from A0…"`; every shipped anchor passes).
- [ ] **Step 2:** FAIL → rewrite the 17 texts, e.g. `"A piano's 88 keys run from A0 up to C8, a little over seven octaves."`, `"Queen's \"Bohemian Rhapsody\" spent nine weeks at No. 1 in the UK from late 1975, despite its length."` → PASS. Regenerate `docs/anchors.md`.
- [ ] **Step 3: STOP** — Michael reviews the 17 rewrites in `docs/anchors.md` (wording only). Continue on his OK. Stage.

### Task 4: Did-you-know candidates (tiers 1–6)

**Files:**
- Create: `server/src/quiz/arrange/candidates.ts` (`candidatesFor`), `server/src/quiz/arrange/playlistLinks.ts`, `server/src/quiz/arrange/funMaths.ts`, `server/src/quiz/arrange/chorusLine.ts`, `server/src/quiz/arrange/arrange.wording.consts.ts` (2–4 phrasings per kind)
- Modify: `server/src/templates/render/didYouKnowFor.ts` → delete (its anchor / wiki / original logic moves into `candidates.ts`); `server/src/consts/didYouKnow.consts.ts` (delete `FALLBACK_DID_YOU_KNOW`, `TOPIC_WORLDS`; `FACT_SPOILERS` gains `key`, `length`, `chorus`, `rank` patterns), `server/src/templates/wikiFacts.ts` or a new `namedWikiFact` helper
- Create: `server/src/types/arrange.types.ts`
- Test: `server/src/quiz/arrange/candidates.test.ts`, `playlistLinks.test.ts`, `funMaths.test.ts`, `chorusLine.test.ts`

**Interfaces:**
- Consumes: `CardFact`, `factsOf` (Task 1).
- Produces:
```ts
const DYK_TIER = { anchor: 1, wiki: 2, original: 3, playlistLink: 4, maths: 5, chorus: 6, teaser: 7, clue: 0 } as const; // consts/arrange.consts.ts
interface DykCandidate { text: string; sourceUrl: string | null; tier: DykTier; touches: CardFact[] }
function candidatesFor(finding: Finding, tracks: QuizTrack[], anchors: Anchor[], rng: Rng): DykCandidate[] // tiers 1–6, best first
```
- `touches`: what the text reveals. Wiki/original: `FACT_SPOILERS` matches × the card's tracks. Playlist link: the shared fact of both tracks. Maths: `length` of every track summed. Chorus line: `chorus` of its track.
- Wiki naming: keep a sentence if it contains the song's short title or artist (case-insensitive); if it starts with `It `/`The song `/`The single `, replace that subject with the label; otherwise skip.
- Playlist link: same year / album / key / artist between a card track and another playlist track; `"Prowler '88" came out the same year as "Wasted Years".`
- Maths: ≥ 2 card tracks (or the card track + its playlist neighbours) total length → walking km at `TEMPLATES.anchors.walkingKmPerHour`, and sound distance at `soundMetresPerSec` for one track; numbers via `formatNumber`.

- [ ] **Step 1: Failing tests:** `a sentence with no song name is never shown bare` (Bohemian "Despite its length…" fixture → skipped; "It topped…" → `"Bohemian Rhapsody" topped…`) · `an anchor card offers its own anchor first` · `a song card never gets another anchor's fact` · `a playlist link names both songs and touches both years` · `fun maths touches the lengths it adds up` · `a chorus line is labelled with its song` · `a song with nothing connected gives no candidates`.
- [ ] **Step 2:** FAIL → implement → PASS. Stage.

### Task 5: Clues that narrow

**Files:**
- Create: `server/src/quiz/arrange/clues.ts` (`clueFor`), `server/src/quiz/arrange/narrows.ts`, clue phrasings in `arrange.wording.consts.ts`
- Test: `server/src/quiz/arrange/clues.test.ts`, `narrows.test.ts`

**Interfaces:**
- Produces:
```ts
interface Clue extends DykCandidate { tier: typeof DYK_TIER.clue; rulesOut: string[] } // option ids it eliminates; [] for swipe
function clueFor(payoff: Finding, tracks: QuizTrack[], rng: Rng): Clue | null
function narrows(clue: Clue, payoff: Finding): boolean
```
- `narrows`: single/multi → `rulesOut` non-empty, contains no correct id, and ≥ 2 options remain; swipe → always true (generators below only produce non-deciding relations for swipe).
- Clue families (spec examples are the reference wording, each "Remember…/Hold on to this…", never naming the card):
  - `fillBlank` / `sharedBlank`: blank word occurs in the song title → "that chorus keeps coming back to the song's own title"; else first letter of the blank word → "the missing word starts with 'T'". `rulesOut` = options failing the hint.
  - `whichKey` / `minorMajor`: mode of the answer key → "'X' is in a minor key". `rulesOut` = options of the other mode.
  - year family (`oldest`, `newest`, `decadeSong`, `tenYearsLater`, `ageAnchorLegal`, `generation`): title contains a 4-/2-digit year that isn't the release year → "'Prowler '88' isn't from 1988, whatever the title says"; else decade relation to a non-answer playlist song ("came out the same decade as 'Y'") only when it rules out ≥ 1 option.
  - `sameAlbum` / `artistMost`: "'X' has a sibling in this playlist".
  - other checks → `null`.

- [ ] **Step 1: Failing tests:** `a clue that leaves one option standing is rejected` · `a clue that rules out the right answer is rejected` · `the key clue rules out the other mode` · `a title year that is not the release year gives the misleading-title clue` · `the blank clue never contains the blank word` · `checks without a clue family give null`.
- [ ] **Step 2:** FAIL → implement → PASS. Stage.

### Task 6: Arrange step + teasers + wiring

**Files:**
- Create: `server/src/quiz/arrange/arrangeQuiz.ts`, `server/src/quiz/arrange/teasers.ts`
- Modify: `server/src/types/arrange.types.ts`, `server/src/quiz/buildQuiz.ts` (pick → render → `arrangeQuiz`; card ids `c1…cN` assigned **after** arranging), `server/src/templates/pick/pickCards.ts` (keep its shuffle; arrange reorders)
- Test: `server/src/quiz/arrange/arrangeQuiz.test.ts`, `server/src/quiz/buildQuiz.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 4, 5.
- Produces:
```ts
interface ArrangeItem { stored: StoredCard; facts: CardFact[]; finding: Finding | null } // finding null = AI card (phase 5): no clue, no payoff, no candidates of its own yet
function arrangeQuiz(items: ArrangeItem[], ctx: { tracks: QuizTrack[]; anchors: Anchor[]; rng: Rng }): StoredCard[]
```
- Algorithm:
  1. Payoff: first item (rng order) with a `finding` whose `clueFor` passes `narrows`; it goes last. Clue host: among indexes 2–4 of the rest, the item whose best spoiler-free candidate has the highest tier number (none = best host); never a host whose best is tier 1–2. No payoff or no host → no clue.
  2. Did-you-know per card in final order: first candidate not seen in this quiz whose `touches` share no `sameFact` with any **other** card's `facts`. The clue is exempt from the check against the payoff only.
  3. Teaser for cards still empty: topic of a later card not teased yet (one per topic), phrasing from `arrange.wording.consts.ts` (e.g. `musicTheory` → "Coming up: a question about tempo. Listen to how fast these songs feel."); touches nothing.
  4. Else `null`.

- [ ] **Step 1: Failing tests:** `a 3-card quiz gets no clue and does not crash` · `a year fact never appears as did-you-know while a year card about that song is in the quiz` · `the clue never replaces an anchor or wikipedia fact` · `the payoff is last and the clue sits on card 3, 4 or 5` · `a teaser only names a topic that comes later` · `no did-you-know text repeats in a quiz` · `an AI item (finding null) is kept and never becomes the payoff` · buildQuiz: `same seed gives the same arranged quiz`; existing `a playlist with only years and lengths still builds a quiz` still passes.
- [ ] **Step 2:** FAIL → implement → `pnpm test && sh .superpowers/sdd/int.sh && pnpm lint && pnpm typecheck && pnpm knip && pnpm format:check` (by exit code) PASS. Stage.
- [ ] **Step 3: STOP — Michael plays.** Server on the branch, Michael generates quizzes on his playlists (README "Play a quiz"); collect his notes before plan Task 15.

---

After this plan: parent plan Task 15 (`cards:sample`) and Task 16 (docs + phase gate; also update card catalog spec §13 to point here), then the hard stop before phase 5.
