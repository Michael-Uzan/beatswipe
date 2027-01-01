# Phase 4 — Card Catalog + Template Engine — Design

Date: 2026-12-22 · Status: draft, awaiting approval · Parent: `2026-12-16-playlist-quiz-design.md` (§6.2 template engine, §6.6 topics, §12 phase 4)

## 1. What and why

Phase 4 makes BeatSwipe playable with **no AI**: a 10-card quiz built only from deterministic template cards, plus quiz sessions, `/answer` and `/summary` (unchanged from the parent design §7). This doc pins down what the parent left open (§14 "exact template wording and the false-statement generators"): the full card catalog, how cards are built, how false statements are made, and the topic split.

**Why the catalog matters:** in phase 4 templates are 100% of the quiz, and later they are the 35% floor plus the backfill when AI cards are rejected. They must be varied enough that replays don't feel repeated, and they must never be wrong.

**The feel Michael wants:** music facts plus a bit of general knowledge, always connected to music, so every card teaches something. Creative, real-world comparisons ("you could do CPR to Track 4", "sunlight reaches Earth before Track 4 ends") — not dry stats.

## 2. Goals, non-goals, anti-goals

**Goals**
- A fact-check + wording engine where code computes every answer.
- ~30 song checks across 7 topics + a library of **music-connected anchors** that combine with song facts into many unique cards.
- Every card shows a **"did you know"** line after answering, right or wrong — **always a music fact** (about the song, or a sourced music fact tied to the anchor).
- Fresh replays: random but seeded wording, anchors not repeated from the playlist's recent quizzes.

**Non-goals (phase 4)**
- AI cards, judge, card pool (phases 5–6).
- Matching playlist artists to legend anchors ("Michael Jackson is in your playlist → his facts first") — deferred until after phase 4.
- Non-English wording.

**Anti-goals**
- A card whose answer is wrong — including a wrong anchor fact or a "did you know" that teaches something false. Fewer cards beats one wrong card.
- A false statement built from *missing* data ("not a cover" just because MusicBrainz has no cover flag).
- Anchors about politicians/divisive figures, or personal/negative claims about living people.
- Clunky machine-glued sentences.

## 3. Constraints (from data and project rules)

Coverage on 105 eval tracks (phase 3 eval, 2026-12-20):

| Data | Coverage | Notes |
|---|---|---|
| trusted release year | 97% | untrusted years excluded from year cards |
| chorus quote | ~90% | stored in Mongo; raw lyrics only in Redis |
| Deezer rank, duration, album | ~100% | rank is a snapshot at match time |
| MB writers / producers / isCover / basedOn | 71% | lists may be **incomplete**; `basedOn` = original work **title only**, no artist |
| BPM + key (GetSongBPM) | 39% | key may be null when BPM exists |
| Wikipedia extract | 71% | free text → **not used by templates** (AI only) |

- Max 150 lines per source file; suffix conventions (`.consts.ts`, `.config.ts`, `.utils.ts`, `.types.ts`, `.schemas.ts`); topics/formats as `as const` sets.
- Quiz uses ≤ 15 matched tracks, numbered `Track N` in playlist order (parent §13).
- Lyrics on a card: max 2 chorus lines and ≤ 25 words (data-privacy rule).
- **Cover rule (decided 2026-12-20):** for covers, the original song's facts back only cover-type cards; year/chart/popularity facts always come from the cover recording's own data. Templates never read the wiki text, so for phase 4 this means: year, length, rank, album of a cover = the cover's own values.

## 4. Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | **Fact checks + wording tables.** Pure check functions return findings with the truth computed; wording lives in separate tables (2–4 phrasings per check × format); a renderer fills slots; a picker chooses 10. | One extra layer, but adding wording never touches logic, each check is unit-testable, only check functions decide truth. |
| B | One generator file per card type (logic + text together) | Fast for 5 cards; at ~40 the same logic is copied per format and wording is scattered. |
| C | Rules as JSON data + generic evaluator | Flexible, but a mini-language to build/debug and loses TS type safety. Overkill. |

Michael picked **A** (it is his "conditions first, then sentences" idea) and extended it with the anchor library (§7).

## 5. How a card is built

```
tracks ──► checks ──► findings ──► picker ──► renderer ──► card + reveal
              ▲                                   ▲
           anchors                          wording tables
```

- **Check** — pure fn `(tracks, ctx) => Finding[]`. Only checks decide truth.
- **Finding** — one usable fact: `{ checkId, format, tracks, truth, values, difficulty: 'obvious'|'near', anchorId?, options? }`. For single/multi it carries the options and which are correct.
- **Wording table** — per `checkId × format`, 2–4 templates with slots: `{track:N}` → `Track 3 ("Zombie")`, `{value}`, `{anchor.subject}`, `{measure}`…
- **Renderer** — picks a template with the quiz seed, fills slots, fails (throws) on any unfilled slot.
- **Reveal** — `{ correct, correctAnswer, explanation, didYouKnow: { text, sourceUrl? }, evidence }`. `explanation` states the real numbers ("Track 3 is 4:12 — 26 Bolt runs"). `didYouKnow` always present.

**Truth rules for every check**
1. Every track in the finding must have the needed data; missing data never counts as "different" or "no".
2. **Margins**: no card when the value is too close to the line (§6 per check). Near-miss falses still respect it.
3. **One-way checks** emit only true findings (data is trustworthy when present, not when absent).
4. Single/multi: every wrong option must be checked false against real data, not just "not chosen".

## 6. Song checks (music-only)

Format: S = swipe, 1 = single choice, M = multi select. "One-way" = only true statements.

### RELEASE_HISTORY (trusted years only)
| id | Formats | True / false rule | Margin / notes |
|---|---|---|---|
| `oldestNewest` | S, 1 | "Track 3 is the oldest song here" / "Which is newest?" false S: name another track | unique min/max year, no tie |
| `orderOfThree` | 1 | "Put these 3 in order" — options are orderings; wrong ones = real wrong orders | 3 distinct years |
| `tenYearsLater` | S | "Even 10 years later, Track 2 would still be older than Track 5" — true iff yA+10 < yB | skip if yA+10 = yB |
| `decadeSong` | S | "Track 6 is a 90s song" — false uses a neighbouring decade | near-miss: year within 2 of decade edge |
| `ageAnchorLegal` | S | "Track 3 is old enough to drink in the US (21)" | skip ages 20–22 (month unknown) |
| `parentSiblings` | S | "Track 3 is old enough to be Track 8's parent" (true ≥ 23, false 14–20) · "Track 1 and Track 6 could be siblings" (true ≤ 3, false 6–12) | no card at other gaps (changed 2026-12-28) |
| `generation` | S, 1 | "Track 9 is Gen Z" (born 1997–2012, Pew ranges) | skip years ±1 of a boundary |

### MUSIC_THEORY (GetSongBPM; BPM only when 60–200)
| id | Formats | Rule | Margin |
|---|---|---|---|
| `minorMajor` | S | "Track 5 is in a minor key" | key present |
| `whichKey` | 1 | "Which key is Track 2 in?" — distractors: other tracks' real keys or neighbouring keys | key present |
| `runTempo` | S | "You could run to Track 3 — it's above 150 BPM" | ±5 BPM |
| `cprTempo` | S | "You could do CPR to Track 4" (100–120, AHA) | ≥ 3 BPM inside / outside edges |
| `houseTempo` | S | "Track 6 has a house-music tempo" (120–130) | ±3 BPM |
| `djMix` | S | "A DJ could mix Track 4 into Track 8 smoothly" — true iff BPM within 3% **and** Camelot-compatible keys | false only when gap ≥ 8% or keys clash |
| `dancefloorStops` | S | "If a DJ mixed Track 2 into Track 7, the dancefloor would stop dancing" — true iff BPM gap ≥ 15% | false only when gap ≤ 5% |
| `sharedKey` | S, M | "Track 5 and Track 9 share a key" / "Which songs are in the same key?" | both keys present |
| `relativeKeys` | S | "Track 2 and Track 8 are secret relatives — same notes" (relative major/minor) | both keys present |
| `tuningNote` | S | "Track 2 is in A — the note every orchestra tunes to (440 Hz)" | key present; false uses a different track |

Camelot compatibility: same code, ±1 number same letter, or same number other letter.

### ARTISTS_CREDITS (MusicBrainz; all **one-way** — writer lists may be incomplete)
| id | Formats | Rule |
|---|---|---|
| `manyWriters` | S | "It took 4+ writers to make Track 6" (true only when MB lists ≥ 4) |
| `footballTeamWriters` | S | "Track 6 had more writers than a football team has players" (≥ 12) — anchor-flavoured |
| `wroteAlone` | S | "One person wrote Track 3 all alone" — only when MB lists exactly 1 writer **and** that writer is the performing artist |
| `sameProducer` | S | "The same producer worked on Track 2 and Track 9" — shared name |
| `sharedWriter` | S, M | "Track 1 and Track 4 share a writer" / "Which songs share a writer?" (M options: only tracks with MB writers; wrong ones must share no writer — accepted risk noted in §12) |

### COVERS_SAMPLES (MusicBrainz)
| id | Formats | Rule |
|---|---|---|
| `isCover` | S | "Track 7 is a cover" / "Track 7 is wearing someone else's clothes" — **one-way** |
| `whichIsCover` | 1 | "Which of these is a cover?" — 1 cover + 3 *strong originals* (MB found, not cover, performer is in its own writers list) |
| `basedOn` | S, 1 | "Track 7 is based on a song called 'X'" — false/distractors use other tracks' real titles or other `basedOn` titles |

### LYRICS (chorus quote; max 2 lines shown)
| id | Formats | Rule |
|---|---|---|
| `whichChorus` | 1, S | "Which song has these chorus lyrics?" / false S: Track B's chorus shown as Track A's. Never when the shown chorus contains or nearly spells the title of a song the card names or offers (changed 2027-01-01) |
| `fillBlank` | 1 | blank one word (not a stop word, ≥ 4 letters); 3 distractors from other choruses, none appearing in that line |
| `sharedBlank` | 1 | 2–3 choruses containing the same non-stop word, all blanked: "Fill the blank in all of these" (rare bonus) |
| `wordListMention` | S | one listed word hidden in the chorus: "Is it a day of the week?" — fixed word lists: days, colors, numbers two–ten, body parts (changed 2026-12-28, no multi) |
| `fewWords` | S | "Track 3's chorus uses fewer than 10 different words" — skip 9–11 |
| `mostLove` | 1 | "Which chorus says 'love' the most?" — unique max, count ≥ 2 |

### SONG_STATS (new topic — length, popularity, album, artist)
| id | Formats | Rule |
|---|---|---|
| `longestShortest` | S, 1 | unique max/min, gap ≥ 10 s to next |
| `mostPopular` / `hiddenGem` | S, 1 | Deezer rank max/min, gap ≥ 20% to next |
| `popularDespiteAge` | S | "Track 2 is more popular than Track 8 even though it's 20 years older" — rank gap ≥ 20%, year gap ≥ 10 |
| `sameAlbum` | S | normalized Deezer album equal — **one-way** (songs appear on many albums) |
| `titleTrack` | S | song title = album title — **one-way** |
| `artistMost` | 1 | "Which artist shows up most?" — unique max ≥ 2 |

## 7. Anchors (music-connected general knowledge)

### 7.1 Model
An **anchor** is a sourced real-world value. A **measure** is a song-side number of the same kind. A **comparison** joins them. Any anchor × any measure of the same kind × any comparison → a card, so cards keep changing.

| Kind | Unit | Measures (song side) | Comparisons |
|---|---|---|---|
| `duration` | seconds | Track N length · shortest/longest song · Tracks A–B back to back · whole playlist | longer/shorter · fits N times · "before it ends" |
| `year` | year | Track N year · oldest/newest song | before/after ("older than Taylor Swift") |
| `span` | years | age of Track N · gap between two tracks | more/less than |
| `rate` | per minute | Track N BPM | above/below · inside/outside range |
| `count` | number | writers of Track N · different words in Track N's chorus · Track N length in whole minutes | more/fewer (wording names both units) |
| `distance` | metres | Track N length × speed (sound 343 m/s, walking ~5 km/h stated on the card) | farther/shorter |
| `fact` | — | none (song slot for flavour) | fixed true/false science statement ("In space, Track 1 would be silent") |

### 7.2 Anchor record
```ts
{
  id: 'boxingRound',
  world: 'theory' | 'instruments' | 'legends' | 'screenSport' | 'ancient' | 'science',
  kind: 'duration',
  value: 180,              // or range: { min, max } for fuzzy anchors (CPR 100–120, cigarette 300–420 s)
  subject: 'a pro boxing round',
  fact: 'A pro boxing round lasts 3 minutes.',     // shown on the card — player needs no prior knowledge
  didYouKnow: '…music-connected fact…',            // shown after answering
  source: { url, checkedAt },                       // one per claim (fact + didYouKnow)
}
```
- The anchor fact is **on the card**, so the card tests the song, not memory of the anchor.
- **Every anchor connects to music**: either the anchor is musical (4′33″, Stairway 8:02, 88 piano keys) or its `didYouKnow` is a music fact about it (e.g. a sourced music fact about Usain Bolt or Shaquille O'Neal).
- **Margins**: fixed anchors — duration ≥ max(10 s, 10%), year — skip the anchor's own year, rate ≥ 3 BPM. Range anchors fire only when the measure is clearly inside or ≥ 10% outside the range.
- **Content rules**: public, sourced facts only; light tone; no politicians or divisive figures; nothing about health, crime or relationships of living people.
- **No source → no anchor.** An unverifiable claim is dropped, not softened.

### 7.3 Worlds and seed anchors (all **to verify** in the library task)
| World | Seeds |
|---|---|
| theory | 7 notes in a major scale · 12 notes in an octave · 88 piano keys · A = 440 Hz tuning note |
| instruments | guitar 6 strings · bass 4 strings · violin 4 strings · harp 47 strings · piano range ~7 octaves · Fender Telecaster 1950 / Stratocaster 1954 · Les Paul 1952 · flute (oldest known instrument family) — counts vs writers/chorus words, years vs track years |
| legends | Michael Jackson born 1958 · Thriller 1982 · Beatles 1960–1970 · Madonna born 1958 · Taylor Swift born 1989 · Led Zeppelin 1968–1980 · Stairway to Heaven 8:02 · Bohemian Rhapsody 5:55 · Hey Jude 7:11 · John Cage 4′33″ |
| screenSport | The Matrix 1999 · Into the Wild 2007 (Eddie Vedder soundtrack) · MTV 1981 · Woodstock 1969 · Bolt 100 m 9.58 s · mile record 3:43 · boxing round 3 min · football half 45 min · football team 11 · Friends episode ~22 min |
| ancient | bone flutes ~40,000 years · Hurrian hymn ~3,400 years · Viking and African talking-drum facts (only with sources) |
| science | speed of sound 343 m/s · human hearing 20 Hz–20 kHz · dog hearing up to ~45 kHz · no sound in a vacuum · octave = double frequency · sunlight to Earth ~8 min 20 s |

**Library growth — in steps (Michael, 2026-12-22):**
- **Phase 4:** the engine + a **starter set of ~15 anchors** (spread over all 6 worlds and all kinds), each web-checked with a source; Michael reviews before cards use it.
- **After phase 4:** follow-up content PRs, one batch at a time (~30–50 anchors, usually one or two worlds per batch), same check + review. No fixed cap; target is several hundred, because the player notices repeated *anchors and did-you-know lines* long before repeated measures or wording.
- Batch drafting may be sped up later (e.g. an agent that drafts a batch with sources), but every anchor still needs a source link and Michael's review — no unreviewed anchor is ever used. **Where anchors live and how Michael reviews them:**
- Source of truth: one **JSON file per world** in `server/src/config/anchors/` (`theory.json`, `instruments.json`, …) — plain fields, no code, easy to add/delete an entry. Zod-validated in a unit test (every anchor has value/range, fact, didYouKnow, source, world, kind).
- Each anchor has `status: 'draft' | 'approved'`. **Only `approved` anchors reach cards.** New batches come in as `draft`; Michael flips them to `approved` (or deletes them) when reviewing.
- `pnpm anchors:review` generates `docs/anchors.md`: one table per world — id, kind, value, card fact, did-you-know, source link, status — for reading on GitHub. A test fails if it is out of sync with the JSON, so the review page is always current.

### 7.4 Anchor formats
Anchor cards use all three formats: swipe ("Track 3 is older than YouTube"), single ("Which song could Bolt run 20 times during?"), multi ("Which songs are older than YouTube?"). Single/multi options are other quiz tracks with the measure; same margin rule per option.

### 7.5 Anchor wording
Hand-written per `kind × comparison × format` with slots `{anchor.fact}`, `{anchor.subject}`, `{measure}`, `{n}`. Measures provide noun phrases ("Track 3 (\"Zombie\")", "the shortest song here", "Tracks 1–3 back to back", "this whole playlist"). Example:
> *Usain Bolt's 100 m world record is 9.58 seconds. Could he run it 20 times during the shortest song here?*
> ✔ True — the shortest song is 3:41, enough for 23 runs. *Did you know: …*

## 8. False statements and difficulty
- Never invent data: a false swipe is a real check whose computed truth is false, or a real value moved.
- Moved values — **obvious**: years ±10+, BPM ±30+, length ±60 s+; **near**: years ±2–4, BPM ±8–15, length ±20–40 s (still outside the margin).
- Single-choice distractors: other tracks' real values first, then moved values; never two options equal.
- Swapped-track falses ("Track B's chorus as Track A's") count as obvious.
- Per quiz: mostly obvious, **2–3 near-miss cards** (Claude's call, Michael accepted).

## 9. Assembling a quiz (10 cards)
1. Run all checks on the quiz tracks → candidate findings.
2. Picker (seeded by quiz id): 5 swipe / 3 single / 2 multi (parent §6.4 ratio); swipes ~50% true; **≤ 3 anchor cards**; each `checkId` at most once; each track in ≤ 3 cards; 2–3 near-miss; spread topics (≤ 3 cards per topic when possible).
3. **No repeats across replays (Michael, 2026-12-22).** Every card has a **fingerprint** = `checkId + sorted track ISRCs + anchorId?` (wording excluded, so a reworded repeat still counts). Fingerprints and anchor ids are stored on each quiz. The picker skips fingerprints **and** anchors seen in this playlist's last **7** quizzes (`config`: `recentQuizzesToSkip: 7`, tunable 5–7). When fresh candidates run out, it takes the least-recently-seen ones instead of failing. History is per playlist (no accounts), so friends on the same playlist share it; it lasts as long as the `quizzes` TTL (7 days).
4. Fewer than 10 possible → relax in order: topic spread → format mix → track cap; still short → `partial: true`.
5. Store cards **with** answers in `quizzes`; return without answers.

## 10. Topics
`TOPIC` gains **`SONG_STATS`** (length, popularity, album, artist). Song checks get topics statically (§6). Anchor cards take the topic of their measure (duration → `SONG_STATS`, year → `RELEASE_HISTORY`, rate → `MUSIC_THEORY`, count of writers → `ARTISTS_CREDITS`, chorus words → `LYRICS`) and also carry `anchorWorld` for future topic quizzes.

## 11. Contract and data flow
- **Shared Zod schemas** (`shared/src/`), designed now as the final card shape so phase 5 AI cards and the phase 8 frontend fit it: `QuizCard` (sent without answers: id, format, text, options?, trackNumbers, topics, `origin: 'template' | 'ai'`), `StoredCard` (+ correct answer, finding values, difficulty, anchorId?, anchorWorld?, reveal), `Reveal` (§5), `GenerateResponse` (quizId, tracks list `Track N` → artist/title, cards, partial).
- `/generate` calls `enrichPlaylist` first (warm = instant, cold ≈ 30–35 s), as the phase 3 plan said.
- **Prescan is deferred to phase 5** — only the AI agent uses it (changes parent §12 row 4).

## 12. Testing
- Unit tests per check: true case, false case, margin skip, missing-data skip, one-way never emits false.
- Renderer: every template of every check/kind renders with fixture data with no unfilled slot.
- Picker: ratios, ≤ 3 anchors, no repeated check, track cap, determinism per seed, partial path.
- **Enriched fixture:** new `eval:record-enriched` step saves the enriched track docs of the eval playlists (chorus quotes ≤ 25 words, safe to commit) to `server/evals/datasets/cards/`. Unit tests and `cards:sample` read it offline.
- `pnpm cards:sample` — prints ~50 random rendered cards + reveals from the eval playlists, for Michael to read and catch awkward wording.
- Anchor library: schema test (every anchor has source + didYouKnow + world); values reviewed by Michael.

## 13. Calls made by Claude (check these)
- Credits and covers checks are one-way; `whichIsCover` uses "strong originals"; `sharedWriter` multi accepts a small risk of an unlisted shared writer — drop it if Michael prefers zero risk.
- BPM cards ignore BPM < 60 or > 200 (likely half/double-time errors).
- Margin values in §6–§8 are first guesses; tune with `cards:sample`.
- New topic `SONG_STATS`; anchor cards topic = measure's topic.
- Anchor content rules (no politicians/divisive figures, nothing personal about living people).
- "Did you know" for song checks (Michael, 2026-12-27, replaces the first draft — writer/album/year/BPM facts were dull): a sentence from the song's Wikipedia extract that has a hook (record, first, No. 1, award…), never the opening definition, never one that spoils the card's own fact, never for covers (their article is the original's); then the cover's original title; then an approved library fact from worlds matched to the card's topic. No fact repeats within a quiz. Never drop a card for it. Anchors use their own record.
- Cards name songs by short title in quotes ("Zombie"), not "Track 3" — players don't know playlist numbers. The artist is added only when two songs share a title.

## 14. Docs
- README updated in the phase 4 PR (workflow rule: new phase + endpoints): status line, `/generate` `/answer` `/summary`, `templates/` folder, `anchors:review` + `cards:sample` commands, link to `docs/anchors.md`.
- CLAUDE.md structure + commands updated to match.

## 15. Left to the builder
- Exact folder layout under `server/src/templates/` (checks/, wording/, picker/, render/; anchors in `config/anchors/`) within the 150-line rule.
- Stop-word list and the fixed word lists (days, colors, numbers, body parts).
- Seeded RNG choice.
- Final wording text, 2–4 per check × format, following the examples here.
