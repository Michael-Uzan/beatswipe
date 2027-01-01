# Playlist Quiz — Design

Date: 2026-12-16 · Status: draft, awaiting approval

## 1. What and why

A Tinder-style music quiz. The user pastes a YouTube / YouTube Music playlist link; the backend builds a 10-card quiz about those songs. Cards are **swipe true/false**, **single choice**, **multi select**, or **guess the song** (type the title after hearing 1 second of it, see the [guess the song design](2026-12-31-guess-the-song-design.md)). The frontend sends each answer, the backend grades it and returns the explanation + evidence.

Example cards:
- "Track 2 (Hurt) and Track 7 (All Along the Watchtower) are both covers of songs first recorded by other artists." → swipe
- "Which track in this playlist has the highest BPM?" → single choice
- "Select all tracks in a minor key." → multi select

**Why:** portfolio piece + a learning project for Michael. The parts that should be clean and explainable in an interview are the **bounded agent loop**, the **caching layers**, and the **"code owns the facts"** verification.

## 2. Goals, non-goals, anti-goals

**Goals**
- Backend first, testable in Postman phase by phase; frontend after.
- Quiz is 35% deterministic template cards, 65% AI cards.
- Claude runs inside a fixed loop (max 5 rounds) with a small set of tools.
- Every expensive thing is cached: imports, enrichment, tool calls, AI runs, card templates.
- Correct answers never leave the server before the user answers.

**Non-goals (v1)**
- User accounts / login. Quizzes are anonymous sessions.
- Hebrew / non-English songs (English Wikipedia only).
- Spotify as an input (see §4). Deezer as an input.
- Multiplayer, leaderboards, deployment. Deployment gets its own design later.

**Anti-goals — failures even if the app "works"**
- A card whose "correct" answer is wrong (hallucinated fact). Worse than fewer cards.
- Answers or evidence visible in the `/generate` response.
- Unbounded token spend (no round cap, no cache, no per-quiz budget).
- Storing full song lyrics durably.

## 3. Stack

React + Vite · Express · TypeScript (strict) · MongoDB · Redis · Zod · ESLint · Anthropic TypeScript SDK · Vitest.

Repo: pnpm workspaces at `~/Documents/code-projects/playlist-quiz`:
- `shared/` — Zod schemas + inferred types used by both sides (quiz card, answer, API shapes, topic/format sets).
- `server/` — Express API.
- `frontend/` — React app (phase 8).

Mongo + Redis run locally via `docker compose`.

### 3.1 Folder layout (modeled on `hlid` + `portfolio`)
```
server/src/
  app/          express app, route registration, error middleware
  routes/       playlists.routes.ts, quiz.routes.ts
  sources/      one folder per external API: youtube/ deezer/ getSongBpm/ wikipedia/ musicBrainz/ lrclib/
  import/       title parsing + Deezer matching
  enrich/       enrichment orchestration, chorus extraction
  prescan/      playlist signals
  templates/    deterministic card generators
  agent/        loop, tools/, prompts/
  verify/       checks + judge
  pool/         card pool + replay selection
  quiz/         sessions, grading, summary
  guess/        the guess-the-song card
  cache/        redis wrapper + key builders
  db/           mongo collections + indexes
  config/       *.config.ts — tuning (ratios, TTLs, limits, timeouts)
  consts/       *.consts.ts — fixed value sets (topics, formats, tool names, error codes)
  types/        *.types.ts
  schemas/      *.schemas.ts — zod
  utils/        *.utils.ts — pure functions only, no module-level consts
server/evals/   datasets, runners, results (see §10)
shared/src/     schemas/ types/ consts/
frontend/src/   portfolio-style layout (phase 8)
```
- **File suffixes** as in `portfolio`: `.types.ts`, `.consts.ts`, `.config.ts`, `.schemas.ts`, `.utils.ts`, `.test.ts`. A module named after its one main export (`parseVideoTitle.ts`, `runAgentLoop.ts`) skips the suffix.
- Global folders hold what is shared; a file used by one module sits next to it with the suffix.
- Tests sit next to the file under test (`parseVideoTitle.test.ts`).

### 3.2 Code rules (enforced by ESLint where possible)
- **Max 150 lines per source file** (`max-lines`, blank lines and comments skipped); tests up to 300.
- `curly: all` + `@stylistic/curly-newline`, blank line before every `return`, `id-length` (no single-letter names except i/j/x/y/a/b/_).
- No bare string literals for states → `as const` object in `consts/` + derived type; no TS `enum`.
- No inline logic in returned objects; compute named consts first.
- `.utils.ts` = functions only. Utils and module logic are function declarations.
- Frontend: JSX conditionals are `cond ? <X /> : null`, never `&&`.
- Minimal comments: only the non-obvious *why*.

### 3.3 `.claude/` setup (phase 0)
- `CLAUDE.md` — what the project is, stack, structure, commands, links to rules.
- `rules/code-style.md`, `rules/naming-structure.md` — §3.1–3.2.
- `rules/workflow.md` — never commit to or push `main`; branch `feat/…`/`fix/…` + PR; **never commit or push before Michael approves**; never merge; every PR updates the README (or says why not) and has `.claude:` / `README:` / `Verified:` lines; one phase per PR with a review gate (explain files, proof, check questions, wait for "gate passed"); stage files explicitly, never `git add -A`.
- `rules/testing.md` — TDD for pure logic, offline suite, fakes not mocks, each test names the bug it catches.
- `rules/ai-agent.md` — system prompt + tool list are frozen (prompt cache); any prompt/tool change bumps `promptVersion` and needs an eval run before the PR; no model swap without an eval; never send personal data to external APIs.
- `rules/data-privacy.md` — full lyrics never persisted; secrets only in `.env` (never read or printed by Claude); User-Agent = app name + public repo url, no personal info.
- `skills/pr-ready/` — checks + rules/README review + PR draft (adapted from portfolio); never commits.
- `skills/phase-gate/` — gate output: files built, what/why, proof command run, 3 check questions, then stop.
- `skills/run-evals/` — runs the eval suite, compares with the last saved baseline, **asks before any paid run** and states expected cost.
- `settings.json` — allow lint/typecheck/test commands; PostToolUse hook runs `eslint --fix` on edited `.ts(x)` files.

## 4. Data sources (decided after research, Dec 2026)

| Need | Source | Auth | Notes |
|---|---|---|---|
| Playlist input | **YouTube Data API v3** | API key | Public/unlisted playlists only. 10k units/day; ~2 units per import. |
| Clean match, ISRC, release year, popularity, 30s preview | **Deezer public API** (`/search`, `/track/{id}`) | none | Background lookup only. Verified working from Israel. `bpm` field is often 0 — not trusted. |
| BPM + musical key | **GetSongBPM** API; fallback FreqBlog by ISRC | API key | GetSongBPM needs a visible "data by GetSongBPM" link in the frontend footer. Tracks without data simply skip BPM/key cards. |
| Lyrics | **LRCLIB** | none | Full text kept only in Redis (TTL 1h). Code extracts chorus; only chorus + short excerpts reach Claude; Mongo stores only ≤25-word quotes and theme tags. |
| Facts / stories | **Wikipedia** REST summary + Action API search | none | English only. Extract trimmed to ~1400 chars. |
| Credits (writers, producers, covers) | **MusicBrainz** | none (User-Agent required, 1 req/s) | App User-Agent with the public repo url as contact (decided 2026-12-20), no personal info. |

The preview is also downloaded to cut two short clips (1.7 and 2.3 seconds) for the guess card. Only the clips are saved, never the preview or its link ([guess the song design](2026-12-31-guess-the-song-design.md)).

**Why not Spotify:** since Feb 2026, dev-mode apps get playlist items only for the logged-in user's own playlists, the app owner needs Premium, and max 5 users. `audio-features` (BPM/key) has been closed to new apps since Nov 2024. Spotify OAuth may come later as a second input adapter (§10).

## 5. Approaches considered

**Input sources:** Spotify-login-only (rejected: 5-user cap, own playlists only), Deezer links (rejected as input: few Israeli users — kept as lookup), YouTube (chosen), pasted track list (kept as fallback / later adapter), scraping Spotify embed pages (rejected: ToS, fragile). All inputs normalize to one `NormalizedTrack` shape so the pipeline never knows the source (adapter pattern).

**Agent loop:**
- **A. Own loop on the Messages API — chosen.** Explicit `for round 1..5`, parallel tool calls, Redis cache per tool, final round with no tools and a structured-output schema. Full control and most explainable.
- B. SDK Tool Runner — less code, but beta and the loop is hidden. Less learning value.
- C. Managed Agents — hosted loop + sandbox; wrong fit for a fixed loop with our own caching, adds runtime cost.

**YouTube title cleanup:** deterministic code, not AI (Michael asked). AI cleanup is an optional, cached fallback only if the unmatched rate proves bad.

## 6. Pipeline

```
POST /api/playlists/import   { url }
  1. YouTube: playlistItems + videos (title, channel, description, duration)
  2. Parse each video → { artist, title, releaseYear? }       (pure functions)
  3. Deezer match: strict query → loose query → score          (title/artist similarity + duration ±5s)
  4. Save playlist + NormalizedTrack[]; return matched + unmatched list

POST /api/quiz/generate      { playlistId }
  5. Enrich (Promise.allSettled, each cached): BPM/key, Wikipedia summary, MusicBrainz credits, lyrics → chorus
  6. Prescan (pure, ~0ms): yearRange, bpmRange, dominantKeys, recurringArtists, coverCandidates, soundtrack candidates, slim track list
  7. In parallel:
       Template engine  → 4 cards (35%, rounded)
       Agent loop       → 6 cards (65%)
  8. Verifier: Zod, grounding, balance, dedupe → backfill rejected AI cards with extra template cards
  9. Seeded shuffle, store quiz session, return cards WITHOUT answers or the track list

POST /api/quiz/:quizId/answer   { cardId, answer }  → { correct, correctAnswer, explanation, evidence }
GET  /api/quiz/:quizId/cards/:cardId/clips/:n               → WAV (guess cards)
POST /api/quiz/:quizId/guess    { cardId, guess }            → try again, or done + reveal (guess cards)
GET  /api/quiz/:quizId/summary  → score, streak, per-card review; track list once every card is answered
POST /api/playlists/:id/tracks/manual  { videoId, artist, title }  → re-match one unmatched track
```

### 6.1 Title parsing (deterministic, in order)
1. Description has `Provided to YouTube by` → the next non-blank line is `Title · Artist · Artist` (first artist wins).
2. Channel ends in ` - Topic` → artist = channel name without suffix; title = video title.
3. Otherwise: strip noise (`(Official Video)`, `[HD]`, `(Lyrics)`, `(Remastered …)`, `4K`, `ft./feat.`/`(with …)`/`+ Artist` credits…), split on ` - ` (or ` | ` when there is no dash) or take a quoted title; channel minus `VEVO`/`Official` is an artist hint, also used to spot `Title - Artist` uploads.
4. `Released on: YYYY-MM-DD` anywhere in the description gives the release year, whichever rule matched.

The release line goes before the Topic channel (changed in phase 1, from the import eval): the channel can be YouTube's generic `Release - Topic` or a respelled name (`Smasher - Topic` for `sma$her`), while the release line credits the real artist.

The match threshold and noise patterns live in `consts/`. A unit-test fixture of real messy titles drives the parser.

### 6.2 Template engine (deterministic cards)
Built from enriched data only. Initial template set:
- same key (swipe) · highest/lowest BPM (single) · all tracks in minor key (multi)
- oldest/newest release (single) · released in the same decade (swipe) · chronological order pair (swipe)
- same artist appears N times (swipe) · popularity rank comparison (single)

Swipe templates generate a true **or** plausible-false statement to keep the 50/50 balance. Templates only use fields that exist for the involved tracks.

Template cards are cheap to rebuild, so they are not pooled (see §6.5 for AI cards).

### 6.3 Agent loop
- Model from config. **Default `claude-haiku-5-5`** (≈ $0.01 per quiz estimated); `claude-sonnet-5-5` (≈ $0.15) to compare quality. Switch is one config value; comparing both on the same cached playlist is part of phase 6.
- Input: system prompt (frozen → cached by Claude prompt caching) + tool definitions + prescan payload.
- Loop: up to `maxToolRounds = 5`. Each round: Claude may request up to `maxParallelCallsPerRound = 3` tool calls; run them concurrently; every tool result is read/written through Redis by `hash(toolName + args)`. If Claude stops calling tools, go straight to the final round.
- Final round: no tools, `output_config.format` = JSON schema derived from the shared Zod `AiCard[]` schema. (Forced `tool_choice` is not available on current models; structured output is the way to get the final JSON.)
- Per-quiz token budget in config; exceeding it ends the loop early and the verifier backfills.
- Every round's token usage is logged.

**Tools exposed to Claude**
| Tool | Returns |
|---|---|
| `search_wikipedia({ query, entityType })` | trimmed summary, title, url |
| `get_track_lyrics({ trackIndexes })` | chorus + short excerpt for up to 2 tracks |
| `get_track_credits({ trackIndex })` | writers, producers, label, cover/sample links (MusicBrainz) |
| `analyze_playlist_stats({ metric })` | exact min/max/avg/median/counts over the playlist |
| `verify_lyrics_pattern({ wordOrPhrase })` | which tracks contain it and how often |

**System prompt rules (summary):** use only facts from the prescan or this run's tool outputs; refer to tracks as `Track N ("Title")`; swipe statements < 150 chars, ~50/50 true/false; plausible false statements built from real facts of another track; every card carries `evidence.exactProof` — a verbatim 10–25 word quote from a tool output or an exact stat.

### 6.4 Verifier
Rejects an AI card when any of these fail:
- Zod schema valid; `trackIndex` values in range; option ids / correct answers consistent with type.
- `evidence.exactProof` is a substring (after whitespace/quote normalization) of a tool output from **this** run, or matches a stat value for `STATS_AGGREGATION` / `METADATA_EXACT`.
- Not a duplicate of another card (same tracks + same fact type).

**Judge pass (Haiku 5.5, separate call, no tools).** For each card that passed the checks above, the judge sees only: the card (statement/question, options, claimed answer), the **full tool output** the quote came from (not only the quote), and the involved tracks' metadata. It does not see the generator's conversation. It must decide from the evidence alone, not from its own memory, and returns per card (structured output):
- `SUPPORTED` — a true statement is stated by the evidence; a false statement is **contradicted** by the evidence (absence is not enough); for single/multi, the evidence backs every correct option and no wrong option is also true.
- `CONTRADICTED` or `NOT_ENOUGH_INFO` — card rejected.

Code keeps only `SUPPORTED` (fail closed: judge error or timeout → reject). Verdicts are cached by `hash(card + evidence)`. Rejections are logged with the judge's reason. Phase 6 includes a small hand-labeled set (~30 cards) to measure how often the judge agrees with a human.

Then: balance format mix (target 50% swipe / 30% single / 20% multi) and true/false ratio; fill missing slots with template cards excluding already-used templates; seeded shuffle.

### 6.5 Card pool (reuse across playlists and replays)
AI cards are stored by **the songs they mention**, not by playlist.
- Each AI card has a `scope`:
  - `track` / `pair` / `trio` — about 1–3 specific songs (e.g. "Hurt and All Along the Watchtower are both covers"). Stored with placeholders `{{TRACK_A}}`, `{{TRACK_B}}`… and a `trackKey` = sorted ISRCs of the songs involved. **Reusable** in any playlist that contains all of those songs; hydrated with that playlist's track numbers and titles.
  - `playlist` — depends on the whole list (e.g. "which track in this playlist has the highest BPM", or single/multi options drawn from other tracks). Stored with the playlist only; reusable for replays of the same playlist.
- The generator is told to prefer reusable `track`/`pair` cards; swipe cards should almost always be reusable.
- A false statement is keyed by the songs it **mentions**; its falsity must follow from those songs' own facts (judge checks this).

**On `/generate`:**
1. Find pool cards whose `trackKey` ⊆ this playlist's ISRCs, plus `playlist` cards for this playlist.
2. Remove cards shown in this playlist's last 2 plays (play history kept per playlist, no accounts).
3. If the pool covers the 6 AI slots (respecting format mix) → **no Claude call**.
4. Otherwise run the agent loop for only the missing count. The prescan marks which tracks already have many pool cards, so Claude focuses on uncovered songs. New cards that pass the verifier + judge go into the pool.

### 6.6 Topics (ready now, used later)
Future quiz modes by topic (music theory, lyrics, guess the year…) need no redesign if cards are tagged from day one.
- `TOPIC` `as const` set in `consts/`: `MUSIC_THEORY` (key, BPM, mode), `LYRICS`, `RELEASE_HISTORY` (years, eras, order), `ARTISTS_CREDITS` (writers, producers, collaborations), `COVERS_SAMPLES`, `STORIES` (recording, charts, trivia).
- Every card carries `topics: Topic[]` (1–2 values). Template cards get them statically per template. AI cards get them from Claude via the structured-output enum.
- Code checks tags against evidence: `LYRICS` needs a `LYRICS_QUOTE`; `MUSIC_THEORY` needs BPM/key metadata. Mismatch → tag dropped (card kept if another tag remains).
- `cards` collection indexed on `topics`.

**Later, to add topic quizzes:** `/generate` takes optional `topics`; pool lookup filters by them; the topic goes in the **user message** as a focus line, never in the system prompt or tool list (those stay identical so Claude's prompt cache keeps hitting); add more templates per topic; UI picker. If a topic lacks enough cards for a playlist (e.g. few tracks with lyrics), fill from other topics and mark the quiz `partial`.

## 7. Data model & caching

**MongoDB (durable)**
- `tracks` — keyed by ISRC: Deezer data, BPM/key, Wikipedia summary ref, credits, chorus quote (≤25 words), lyric theme tags, `enrichedAt` per source.
- `playlists` — source (`youtube`), source id, `NormalizedTrack[]` refs, unmatched list.
- `guessSongs` — keyed by ISRC: two short WAV clips (1.7 and 2.3 seconds), cover link, album, cover count. No expiry.
- `cards` — the AI card pool: placeholder text, answers, evidence, `scope`, `trackKey` (sorted ISRCs) or `playlistId`, judge verdict, model, promptVersion. Indexed on `trackKey`.
- `playHistory` — per playlist: card ids shown in recent plays.
- `quizzes` — quizId, playlistId, cards **with** answers, answers given, score, createdAt (TTL index, e.g. 7 days).

**Redis (fast, expiring)**
| Key | TTL |
|---|---|
| `yt:playlist:{id}` | 6h |
| `deezer:search:{hash}` | 30d |
| `bpmkey:{isrc}` | 90d (also persisted in `tracks`) |
| `wiki:{hash(query)}` | 30d |
| `lyrics:raw:{isrc}` | 1h — never persisted |
| `tool:{name}:{hash(args)}` | 30d |
| `judge:{hash(card + evidence)}` | 30d |

Plus Claude prompt caching on the frozen system prompt + tools prefix.

## 8. Config (one file, `as const`)
`totalQuestions 10` · `sourceRatio { templates 0.35, ai 0.65 }` · `formatDistribution { swipe 0.5, single 0.3, multi 0.2 }` · `trueFalseBalance 0.5` · `agent { model, maxToolRounds 5, maxParallelCallsPerRound 3, maxWikiExtractChars 1400, maxLyricsChars 2200, tokenBudgetPerQuiz }` · `cacheTtlSeconds {…}` · `match { durationToleranceSec 5, minScore }`.

`formatDistribution` is for a quiz with no guess card. With one, two or three guess cards the other cards are split 5/2/2, 4/2/2 or 3/2/2 (swipe/single/multi), see the [guess the song design](2026-12-31-guess-the-song-design.md).

## 9. Timeouts, retries and limits
| Call | Timeout | Retries | On final failure |
|---|---|---|---|
| Claude generator round | 45s per request (SDK `timeout`) | SDK built-in `maxRetries: 2` (429/5xx/network, backoff, honors `retry-after`) — no hand-written retry loop | stop the loop, keep finished cards, backfill |
| Claude judge | 20s | SDK `maxRetries: 2` | card rejected (fail closed) |
| Whole AI part of `/generate` | **90s deadline**, checked before each round | — | stop loop, backfill |
| Token budget per quiz | config `tokenBudgetPerQuiz`, checked after each round | — | stop loop, backfill |
| YouTube / Deezer / Wikipedia / LRCLIB / GetSongBPM | 5s (`AbortSignal.timeout`) | 1 retry on 5xx/network, small backoff | field missing |
| MusicBrainz | 5s | 1 retry | field missing; calls go through a 1 req/s queue |

The Anthropic client and every source client are injected, so tests use fakes and never wait for real sleeps or timeouts. All values live in `config/`.

## 10. Testing and evals
**Tests** (Vitest, offline, no API keys, run on every PR):
- Title parser: fixture of ~60 real messy YouTube titles/channels/descriptions (Topic, VEVO, "Provided to YouTube by", live, remaster, feat., lyric videos, junk) → expected artist/title/year.
- Matcher: scoring, duration tolerance, strict→loose fallback, threshold edges, recorded Deezer responses.
- Chorus extraction, prescan signals, every template generator (answer correct for the data, true/false balance).
- Agent loop with a **FakeClaude** that plays scripted turns: tool calls, parallel calls, early stop, hits 5 rounds, deadline hit, budget hit, API error, refusal, malformed final JSON.
- Tools: cache hit/miss, arg validation, output trimming.
- Verifier: each rejection rule; judge fail-closed on error/timeout; backfill keeps format mix.
- Pool: trackKey ⊆ playlist, placeholder hydration, recent-play exclusion, topic filter.
- API: routes via supertest against in-memory Mongo + fake Redis; answers never present in `/generate` responses.

**Evals** (`server/evals/`, run by hand or the `run-evals` skill, results saved to `evals/results/<date>.json`, summary in README):
| Eval | Dataset | Metric | Cost |
|---|---|---|---|
| Import / match | ~100 labeled videos from 5–10 real playlists (recorded API responses) | match accuracy, false-match rate, unmatched rate | free |
| Card generation | 5 fixed cached playlists | verifier rejection rate by reason, judge pass rate, format mix, true/false ratio, tokens, $ per quiz, latency | ~$0.05 on Haiku |
| Judge | ~40 hand-labeled cards incl. tricky false statements | agreement with human, **false-accept rate** (headline number) | ~$0.01 |
| Model comparison | same playlists, Haiku vs Sonnet | all of the above side by side | ~$1 |

### 10.1 CI on GitHub (modeled on `portfolio/.github/workflows/ci.yml`)
Runs on every PR and on push to `main`; `concurrency` cancels outdated runs; `permissions: contents: read`.
| Job | Runs | Needs keys? |
|---|---|---|
| `quality` | `pnpm install --frozen-lockfile`, format check, lint, knip, typecheck, unit tests (all workspaces), build | no |
| `integration` (after quality) | API tests against real Mongo + Redis as GitHub `services` containers | no |
| `eval-free` (after quality) | import/match eval on recorded responses; **fails if match accuracy drops below the saved baseline** | no |
| `e2e` (from phase 8) | Playwright on the frontend against a fake backend | no |
| `eval-paid` | card generation + judge evals; **manual only** (`workflow_dispatch`), uses `ANTHROPIC_API_KEY` from GitHub secrets, posts the summary to the run | yes |

Also: `dependabot.yml` (weekly, grouped). Michael sets branch protection on `main`: PR required, `quality` + `integration` + `eval-free` must pass. Paid evals never run automatically — `ai-agent.md` requires a manual run before merging a prompt/tool/model change.

**CD:** out of scope for now (deployment gets its own design). Likely later: frontend on Vercel, server on a container host, MongoDB Atlas + a hosted Redis, deploy on merge to `main`.

## 11. Error handling
- External source failure during enrichment → that field is missing; cards needing it are not generated. Never fails the whole quiz.
- **Minimum 10 matched tracks.** Fewer → `/generate` returns 422 with the unmatched list, so the user can fix tracks by hand (manual endpoint) to reach 10. Import itself accepts any size; the limit is on *matched* songs because cards are about songs.
- Claude error / refusal / budget hit → AI cards from finished rounds kept, rest backfilled by templates. Quiz still has 10 cards if data allows; otherwise fewer, with a `partial: true` flag.
- All request bodies validated with shared Zod schemas; one error-response shape across the API.

## 12. Build phases

Each phase ends with a **review gate**: files explained, a proof (Postman request or test run), check questions, then wait for "gate passed". Work happens on a branch + PR; commit/push only after approval.

| # | Phase | Proof |
|---|---|---|
| 0 | Repo skeleton: pnpm workspaces (shared/server/frontend), TS strict, ESLint rules (§3.2), Vitest, env config with Zod, Express `/health`, docker compose Mongo + Redis, `.claude/` setup (§3.3), CI workflow + dependabot (§10.1), README skeleton | `GET /health` shows Mongo + Redis up; `pnpm lint && pnpm test` green |
| 1 | YouTube adapter + title parser (pure fns, ~60-title fixture tests) + match eval dataset started | `POST /api/playlists/import` returns parsed artist/title per video |
| 2 | Deezer matching + `tracks`/`playlists` storage + Redis cache + manual fix endpoint | import returns `matched 9/10` + unmatched list; second call served from cache |
| 3 | Enrichment: GetSongBPM, Wikipedia, MusicBrainz, LRCLIB + chorus extraction | debug endpoint shows enriched track; lyrics only in Redis |
| 4 | Template engine + quiz sessions + `/answer` + `/summary` — **fully playable, 100% template quiz, no AI** (prescan moved to phase 5) | play a full quiz in Postman |
| 5 | Prescan + agent loop + tools + structured final output + prompt caching + token logging | `/generate` returns 6 AI + 4 template cards; logs show rounds and tokens |
| 6 | Verifier + Haiku judge + backfill; card pool + replay selection; judge accuracy check on ~30 labeled cards; Haiku vs Sonnet comparison | rejected cards logged with reason; replay serves new cards with no Claude call; a second playlist sharing songs reuses their cards |
| 7 | Hardening: rate limiting, error shapes, Postman collection, README | collection runs clean |
| 8 | Frontend: React swipe cards, single/multi, audio preview, results, GetSongBPM credit | play end to end in the browser |
| 9 | Later: Spotify OAuth adapter, pasted-track-list adapter | — |

## 13. Calls made during review (Claude's calls — check these)
- **Playlist size:** import reads the first 50 videos. A quiz uses up to 15 matched tracks, picked deterministically (best match score first, then playlist order). `/generate` stays synchronous (cold ≈ 30–60s, warm ≈ instant); an async job + polling is a later upgrade if it proves too slow.
- **Release year:** the original release year wins — MusicBrainz first-release-date first, then Deezer album date, then the YouTube `Released on:` line. If sources disagree by more than 1 year, that track is excluded from year cards.
- **Unmatched tracks** are dropped from the quiz. "Track N" is the number in the quiz's own track list (matched tracks, numbered 1..n in playlist order). The API returns that list with the summary, once every card is answered, so it can't give away a guess card.
- **Multi select** is all-or-nothing: `correct` is a boolean; the response also shows which options were right so the user sees what they missed.

## 14. Left to the builder
- Exact scoring formula for Deezer matching and the `minScore` value (tune against the fixture).
- Chorus-detection details (repeated-block heuristic).
- Exact template wording and the false-statement generators.
- Express folder layout inside `server/` (within the style rules above).
- Library choices for rate limiting, logging, and swipe gestures.
