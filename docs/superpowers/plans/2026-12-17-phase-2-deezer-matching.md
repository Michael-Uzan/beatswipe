# Phase 2 — Deezer Matching, Storage, Cache Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `POST /api/playlists/import` matches every parsed video to a Deezer track (strict query → loose query → score), saves `tracks` (by ISRC) and the playlist in Mongo, caches YouTube + Deezer responses in Redis, and returns `playlistId`, a per-video match and a summary (`matched 9/10` + unmatched list). `POST /api/playlists/:id/tracks/manual` re-matches one video from a hand-typed artist/title. The import eval grows a match score (accuracy, false-match rate) that CI guards.

**Architecture:** `sources/deezer/` is a thin client (one method, `search`) behind a `DeezerClient` interface, spaced by a shared throttle (Deezer allows 50 req / 5s). Caching is a decorator per client (`withYoutubeCache`, `withDeezerCache`) over a tiny `KeyValueStore` interface, so Redis being down only means "no cache". Matching is pure scoring in `import/` plus a small async `matchTrack`. Mongo access goes through `PlaylistStore` / `TrackStore` interfaces: route tests use in-memory fakes, `*.int.test.ts` hits real Mongo. No enrichment yet (phase 3).

**Tech Stack:** as phase 1. No new runtime dependencies (`node:crypto` for hashing, `mongodb` + `redis` already installed).

**Spec:** `docs/superpowers/specs/2026-12-16-playlist-quiz-design.md` (§4 Deezer row, §6 steps 3–4 + manual endpoint, §7 `tracks` / `playlists` / Redis keys, §8 `match`, §9 source timeouts, §10 matcher tests + import eval match metrics, §11, §12 row 2, §14 scoring formula)

## Global Constraints

- Everything in phase 0 + 1 Global Constraints still holds (≤150 lines per source file, ESLint rules, placement, TDD, fakes, explicit staging, no commit before "gate passed", never read `.env*`, API keys never in errors/logs/recordings).
- Branch: `feat/phase-2-deezer-matching`, cut from `origin/main`. One PR for the whole phase.
- Deezer: no key. `GET https://api.deezer.com/search?q=…&limit=10`. Errors arrive as **HTTP 200** with `{ "error": { "code", "type", "message" } }`; code `4` = quota (50 requests / 5s).
- Deezer calls go through `fetchJson` (5s timeout, 1 retry on 5xx/network) **and** a throttle (`minIntervalMs: 110`, ≈45 req / 5s), plus one extra retry after a quota error (`quotaRetryDelayMs: 5000`).
- Redis TTLs (spec §7): `yt:playlist:{id}` 6h; `deezer:search:{hash}` 30d for hits, **1d for empty results** (catalog grows); failures are never cached.
- Deezer `bpm` is not trusted (spec §4) and not stored. **Preview URLs are signed and expire within hours — not stored**; phase 8 fetches a fresh one by `deezerId`.
- **Release year from Deezer moves to phase 3** (needs `/track/{id}`, one call per track; enrichment owns it). Phase 2 keeps the YouTube `Released on:` year only.
- Queries sent to Deezer contain only artist/title text — no personal data.

## Review Focus

1. **Karaoke / tribute / cover-band / live / remix versions outscoring the original** (Deezer often lists `Hurt (Karaoke Version)` by `Sing Along Band` first) → the original wins via artist similarity + version-marker penalty + rank tie-break. → Task 3 fixture cases.
2. **Deezer partly down or rate-limited mid-import** (quota code 4 in a 200, a 503, a timeout) → retried, then only that video is `lookupFailed`, the rest import; **every** lookup failing → 502 `UPSTREAM_ERROR` naming Deezer; nothing failed is cached, so a re-import retries. → Task 2 + Task 5 tests.
3. **Redis down at request time** → import still works uncached (reads = miss, writes ignored), no 500. → Task 1 + Task 5 tests.
4. **Same song twice in a playlist** (official video + lyric video) → second one `duplicate`, counted once in `matched`. → Task 5 test.
5. **Re-import after a manual fix** → the manual match survives, same `playlistId`, no second playlist document. → Task 4 int test + Task 6 test.

---

### Task 1: Cache store, hashing, throttle

Branch first: `git fetch && git switch -c feat/phase-2-deezer-matching origin/main` (bring this plan file along).

**Files:**
- Create: `server/src/utils/hash.utils.ts`, `server/src/sources/http/createThrottle.ts`, `server/src/types/cache.types.ts`, `server/src/cache/createRedisStore.ts`, `server/src/cache/FakeKeyValueStore.ts`, `server/src/cache/readThrough.ts`, `server/src/cache/cacheKeys.ts`, `server/src/config/cache.config.ts`
- Modify: `server/src/types/http.types.ts` (`Throttle`, `ThrottleConfig`)
- Test: `hash.utils.test.ts`, `createThrottle.test.ts`, `readThrough.test.ts`, `cacheKeys.test.ts` (next to each file), `server/src/cache/createRedisStore.int.test.ts`

**Interfaces:**
- `hashKey(value: string): string` — sha256 hex, first 32 chars.
- `type Throttle = <T>(task: () => Promise<T>) => Promise<T>`; `createThrottle(config: { minIntervalMs: number; now: () => number; sleep: (ms: number) => Promise<void> }): Throttle` — task starts are ≥ `minIntervalMs` apart, in call order; a rejected task doesn't block the next one.
- `interface KeyValueStore { get(key: string): Promise<string | null>; set(key: string, value: string, ttlSec: number): Promise<void> }`
- `createRedisStore(redis: RedisClientType): KeyValueStore` — `SET key value EX ttl`.
- `FakeKeyValueStore implements KeyValueStore` — `Map`, public `ttls: Map<string, number>`, `failing = false` flag that makes both methods reject.
- `readThrough<T>(options: { store: KeyValueStore; key: string; schema: ZodType<T>; ttlSec: (value: T) => number; load: () => Promise<T> }): Promise<T>` — `get` rejecting or a cached value failing `schema` → treated as a miss; `load` rejecting → rethrown, nothing written; `set` rejecting → swallowed.
- `youtubePlaylistKey(playlistId: string): string` → `yt:playlist:<id>`; `deezerSearchKey(query: string): string` → `deezer:search:<hashKey(query)>`.
- `CACHE_TTL_SEC = { youtubePlaylist: 21_600, deezerSearch: 2_592_000, deezerSearchEmpty: 86_400 }`.

- [ ] **Step 1: Write the failing tests:**
  - `hashKey`: `same input gives the same key`, `different input gives a different key`, length 32.
  - `createThrottle` (fake clock: `now` reads a counter that `sleep` advances): `spaces three calls 110ms apart` (recorded start times `[0, 110, 220]`); `a failed task does not stall the queue`; `does not wait when calls are already far apart`.
  - `readThrough`: `second read is served from the store` (`load` called once); `writes with the ttl chosen from the value`; `does not cache a failed load`; `still loads when the store is down` (`failing = true` → result from `load`, no throw); `reloads when the cached value no longer fits the schema`.
  - `cacheKeys`: `deezer key hides the raw query` (`deezer:search:` + 32 hex chars, no artist text in it).
  - `createRedisStore.int.test.ts`: `set then get returns the value and the key has a ttl` (`TTL` > 0), key prefixed `test:` and deleted after.
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `pnpm test` → PASS; `pnpm test:int` (docker compose up) → PASS; lint/typecheck/knip clean.
- [ ] **Step 5:** Stage the files by name.

### Task 2: Deezer client + cache decorators

**Files:**
- Create: `server/src/config/deezer.config.ts`, `server/src/types/deezer.types.ts`, `server/src/sources/deezer/createDeezerClient.ts`, `server/src/sources/deezer/deezer.schemas.ts`, `server/src/sources/deezer/DeezerError.ts`, `server/src/sources/deezer/FakeDeezerClient.ts`, `server/src/sources/deezer/deezer.fixtures.ts`, `server/src/sources/deezer/withDeezerCache.ts`, `server/src/sources/youtube/withYoutubeCache.ts`
- Modify: `server/src/sources/youtube/youtube.schemas.ts` (add `playlistVideosSchema` for the cached value)
- Test: `createDeezerClient.test.ts`, `withDeezerCache.test.ts`, `withYoutubeCache.test.ts`

**Interfaces:**
- `DEEZER = { baseUrl: 'https://api.deezer.com', searchLimit: 10, minIntervalMs: 110, quotaErrorCode: 4, quotaRetryDelayMs: 5000 }`.
- `interface DeezerTrack { deezerId: number; title: string; titleShort: string; artist: string; album: string; durationSec: number; isrc: string; rank: number }`
- `interface DeezerClient { search(query: string): Promise<DeezerTrack[]> }`
- `createDeezerClient(config: { http: HttpDeps; throttle: Throttle }): DeezerClient` — every request runs inside `throttle`; URL `${baseUrl}/search?q=${encodeURIComponent(query)}&limit=10`; body checked by a non-strict Zod schema (`data[].{ id, title, title_short, duration, rank, isrc?, readable?, artist.name, album.title }`); items with no `isrc` or `readable: false` dropped; `{ error.code: 4 }` → `sleep(quotaRetryDelayMs)`, retry once; any other error body, a second quota error, a bad body or a `fetchJson` throw → `DeezerError` (`message` `deezer search failed`, never the query).
- `class DeezerError extends Error` (no `kind` — Deezer has only one failure mode for us).
- `FakeDeezerClient implements DeezerClient` — constructor `(replies: Record<string, DeezerTrack[] | Error>)`; unknown query → `[]`; public `queries: string[]`.
- `withDeezerCache(client: DeezerClient, store: KeyValueStore): DeezerClient` — `readThrough` with `deezerSearchKey(query)`, ttl `deezerSearchEmpty` for `[]`, else `deezerSearch`.
- `withYoutubeCache(client: YoutubeClient, store: KeyValueStore): YoutubeClient` — `readThrough` with `youtubePlaylistKey`, ttl `youtubePlaylist`.

- [ ] **Step 1: Write the failing tests** (`deezer.fixtures.ts` builds bodies shaped like the real response — copy one real `/search` item for the shape; fake `fetch` queues `Response`s and records URLs; `throttle` = pass-through counting calls; `sleep` records ms):
  - client: `maps a search hit to a DeezerTrack`; `drops tracks without an isrc or not readable`; `returns [] for no results`; `retries once after the quota error Deezer sends with status 200` (sleep got `5000`, two fetches); `fails after a second quota error`; `fails on another Deezer error code`; `fails on a malformed body`; `encodes quotes, $ and & in the query` (`sma$her & "x"` round-trips through `new URL(url).searchParams.get('q')`); `runs every request through the throttle`; `error message does not contain the query`.
  - `withDeezerCache`: `second identical search makes no Deezer call`; `caches an empty result for one day and a hit for 30 days` (fake store `ttls`); `does not cache a failure` (fake throws → next call hits the client again).
  - `withYoutubeCache`: `second import of the same playlist makes no YouTube call`; `still works when redis is down`.
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `pnpm test` → PASS; lint/typecheck/knip clean.
- [ ] **Step 5:** Stage.

### Task 3: Matcher — similarity, scoring, strict → loose → swapped

**Files:**
- Create: `server/src/utils/similarity.utils.ts`, `server/src/config/match.config.ts`, `server/src/consts/match.consts.ts`, `server/src/types/match.types.ts`, `server/src/import/deezerQuery.ts`, `server/src/import/scoreCandidate.ts`, `server/src/import/matchTrack.ts`, `server/src/import/matchTrack.fixture.json`
- Create (shared): `shared/src/consts/match.consts.ts` (`MATCH_STATUS`, `MATCH_VIA`), `shared/src/types/match.types.ts`; re-export from `shared/src/index.ts`
- Test: `similarity.utils.test.ts`, `deezerQuery.test.ts`, `scoreCandidate.test.ts`, `matchTrack.test.ts`

**Interfaces:**
- Shared: `MATCH_STATUS = { matched: 'matched', unmatched: 'unmatched', duplicate: 'duplicate', lookupFailed: 'lookupFailed' }`, `MATCH_VIA = { strict: 'strict', loose: 'loose', swapped: 'swapped', manual: 'manual' }`, types `MatchStatus`, `MatchVia`.
- `similarity(a: string, b: string): number` — Sørensen–Dice on character bigrams of `normalizeForCompare(x)` with spaces removed; equal → `1`; either empty → `0`; rounded to 3 places.
- `MATCH = { minScore: 0.75, weights: { title: 0.55, artist: 0.35, duration: 0.1 }, durationToleranceSec: 5, durationZeroAtSec: 30, versionPenalty: 0.25 }` — `minScore` is a starting value; Task 7 tunes it.
- `VERSION_MARKERS = ['live', 'remix', 'karaoke', 'instrumental', 'acoustic', 'cover', 'tribute', 'sped up', 'slowed', 'demo', 'made famous by']`; `ARTIST_JOINERS = [' & ', ', ', ' x ', ' and ', ' feat ', ' ft ', ' with ']` (matched on `normalizeForCompare` text).
- `interface WantedTrack { artist: string; title: string; durationSec: number }`; `interface TrackMatch { track: DeezerTrack; score: number; via: MatchVia }`.
- `strictQuery(wanted: WantedTrack): string` → `artist:"<artist>" track:"<title>"` with `"` removed and whitespace collapsed; `looseQuery(wanted: WantedTrack): string` → `<artist> <title>`.
- `scoreCandidate(wanted: WantedTrack, candidate: DeezerTrack): number` (0–1, 3 places):
  - title = max(`similarity(wanted.title, titleShort)`, `similarity(wanted.title, title)`)
  - artist = max of `similarity(part, candidate.artist)` over `wanted.artist` and its parts split on `ARTIST_JOINERS`
  - duration: `wanted.durationSec === 0` → `0.5`; `|Δ| ≤ 5` → `1`; else `max(0, 1 − (|Δ| − 5) / 25)`
  - weighted sum, minus `versionPenalty` when `candidate.title` or `candidate.artist` contains a `VERSION_MARKERS` word that `wanted.title` doesn't
- `pickBest(wanted: WantedTrack, candidates: DeezerTrack[]): { track: DeezerTrack; score: number } | null` — highest score, ties → higher `rank`; best below `minScore` → `null`.
- `matchTrack(wanted: WantedTrack, deezer: DeezerClient, options: { allowSwap: boolean }): Promise<TrackMatch | null>` — strict search → `pickBest`; miss → loose search → `pickBest`; still a miss and `allowSwap` → `pickBest` on the **same** loose candidates with artist/title swapped (no extra call), via `swapped`. `DeezerError` propagates.

**Fixture** `matchTrack.fixture.json`: `Array<{ case: string; wanted: WantedTrack; strict: DeezerTrack[]; loose: DeezerTrack[]; expected: { deezerId: number; via: MatchVia } | null }>`. Real Deezer responses (Claude records them with `curl` — public API, no key; trim each to the top 10 and slim to `DeezerTrack` fields). ~14 cases, at least: exact hit; karaoke/tribute listed above the original; live vs studio; `(Remastered 2011)` on Deezer; `feat.` only on Deezer's title; parser's `Title - Artist` swap from the phase 1 misses (`Olivia Dean` / `Man I Need`, `She & Him`); `&` vs `and`; official video 40s longer than the track still matches; strict miss → loose hit; junk title (`BAILA LENTO BRAZILIAN FUNK PHONK`) — label from what Deezer actually has; a song not on Deezer → `null`.

- [ ] **Step 1: Write the failing tests:**
  - `similarity`: `identical after normalizing is 1` (`AC/DC` vs `ac dc`); `unrelated is low` (< 0.3); `empty is 0`.
  - `deezerQuery`: `strict query drops quotes from the title` (`"Heroes"` → `track:"Heroes"`).
  - `scoreCandidate`: `penalizes a karaoke version the user did not ask for`; `keeps a live version when the title says live`; `matches one artist of a duo credit` (`sma$her & MC DA$ILVA` vs `sma$her`); `full duration score within 5 seconds, none past 30`; `half duration score when YouTube has no duration`.
  - `matchTrack`: `it.each(fixture)('$case', …)` with a `FakeDeezerClient` keyed by `strictQuery` / `looseQuery` of each case → `{ deezerId, via }` or `null`. Plus `does not search loose when strict is good` (`queries.length === 1`); `does not swap when allowSwap is false`; `passes a Deezer failure up`.
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Implement. Tune weights only if a fixture case says so; report any change at the gate.
- [ ] **Step 4:** `pnpm test` → PASS; lint/typecheck/knip clean.
- [ ] **Step 5:** Stage.

### Task 4: Mongo stores — `tracks` and `playlists`

**Files:**
- Modify (shared): `shared/src/schemas/playlist.schemas.ts`, `shared/src/types/playlist.types.ts`, `shared/src/index.ts`
- Create: `server/src/types/store.types.ts`, `server/src/consts/db.consts.ts` (`COLLECTION = { tracks: 'tracks', playlists: 'playlists' }`), `server/src/db/createMongoStores.ts`, `server/src/db/ensureIndexes.ts`, `server/src/db/FakePlaylistStore.ts`, `server/src/db/FakeTrackStore.ts`
- Test: `shared/src/schemas/playlist.schemas.test.ts`, `server/src/db/mongoStores.int.test.ts`

**Interfaces:**
- Shared, added to the import response:
  - `matchedTrackSchema` (strict) `{ isrc: string; deezerId: number; artist: string; title: string; durationSec: number }`
  - `videoMatchSchema` (strict) `{ status: MatchStatus; via: MatchVia | null; score: number | null; track: MatchedTrack | null }` — `refine`: `track` non-null iff status is `matched` or `duplicate`.
  - `importedVideoSchema` gains `match: VideoMatch`.
  - `importSummarySchema` `{ videos; matched; unmatched; duplicates; lookupFailed }` (ints ≥ 0).
  - `importPlaylistResponseSchema` gains `playlistId: string` and `summary`.
  - Exported types `MatchedTrack`, `VideoMatch`, `ImportSummary`.
- `interface TrackRecord { isrc: string; deezerId: number; title: string; titleShort: string; artist: string; album: string; durationSec: number; rank: number; matchedAt: Date }` — Mongo `_id` = `isrc`.
- `interface StoredPlaylist { id: string; source: PlaylistSource; sourceId: string; importedAt: Date; videos: ImportedVideo[]; unavailable: string[] }`; `type NewPlaylist = Omit<StoredPlaylist, 'id'>`.
- `interface PlaylistStore { findById(id: string): Promise<StoredPlaylist | null>; findBySource(source: PlaylistSource, sourceId: string): Promise<StoredPlaylist | null>; upsert(playlist: NewPlaylist): Promise<StoredPlaylist> }` — `findById` with a non-ObjectId string → `null` (never throws); `upsert` keys on `{ source, sourceId }`, `returnDocument: 'after'`.
- `interface TrackStore { upsertMany(tracks: TrackRecord[]): Promise<void> }` — one `bulkWrite` of `replaceOne` upserts by `_id`; `[]` → no call.
- `createMongoStores(db: Db): { playlists: PlaylistStore; tracks: TrackStore }`; `ensureIndexes(db: Db): Promise<void>` — unique `{ source: 1, sourceId: 1 }` on `playlists`.
- Fakes: same interfaces over `Map`s; `FakeTrackStore.records`, `FakePlaylistStore` generates ids `pl1`, `pl2`, …

- [ ] **Step 1: Write the failing tests:**
  - shared: `a matched video must carry its track`; `an unmatched video must not carry a track`; `response needs playlistId and summary`.
  - `mongoStores.int.test.ts` (db `beatswipe_int_<random>`, dropped in `afterAll`): `upserting the same playlist twice keeps one document and one id`; `findById returns null for a malformed id`; `upsertMany replaces a track by isrc`; `the unique index rejects a second playlist with the same source id` (raw `insertOne` → duplicate-key error).
- [ ] **Step 2:** `pnpm test` / `pnpm test:int` → FAIL.
- [ ] **Step 3:** Implement. Existing phase 1 tests that build `ImportedVideo` get a `match` (add a `fakeVideoMatch()` helper next to `FakeYoutubeClient` if several need it).
- [ ] **Step 4:** `pnpm test && pnpm test:int` → PASS; lint/typecheck/knip clean.
- [ ] **Step 5:** Stage.

### Task 5: Import pipeline — match, dedupe, save, wire up

**Files:**
- Create: `server/src/import/matchVideos.ts`, `server/src/import/markDuplicates.ts`, `server/src/import/summarizeMatches.ts`, `server/src/import/toTrackRecord.ts`
- Modify: `server/src/import/importPlaylist.ts`, `server/src/types/import.types.ts`, `server/src/types/app.types.ts`, `server/src/app/createApp.ts`, `server/src/app/startServer.ts`, `server/src/consts/apiError.consts.ts` (`upstream` → `youtubeUpstream`; add `deezerUpstream: 'Deezer is not answering right now, try again'`)
- Test: `markDuplicates.test.ts`, `matchVideos.test.ts`, `importPlaylist.test.ts`, `server/src/routes/playlists.routes.test.ts`, `server/src/routes/playlists.int.test.ts`; existing `startServer.test.ts` / `health.int.test.ts` updated for the new wiring

**Interfaces:**
- `ImportDeps { youtube: YoutubeClient; deezer: DeezerClient; playlists: PlaylistStore; tracks: TrackStore; now: () => Date }`; `AppDeps.youtube` → `AppDeps.importDeps: ImportDeps`.
- `markDuplicates(videos: ImportedVideo[]): ImportedVideo[]` — position order; a `matched` or `duplicate` video whose ISRC was already seen → `duplicate` (track kept); the first one → `matched`.
- `matchVideos(videos: ParsedVideo[], deezer: DeezerClient, kept: Map<string, VideoMatch>): Promise<{ videos: ImportedVideo[]; tracks: DeezerTrack[] }>` where `ParsedVideo = Omit<ImportedVideo, 'match'>` — a video in `kept` reuses that match, no search; others run `matchTrack(…, { allowSwap: true })` concurrently (the Deezer throttle does the spacing); `null` → `unmatched`; `DeezerError` → `lookupFailed`; result goes through `markDuplicates`; `tracks` = the new matches' Deezer tracks.
- `summarizeMatches(videos: ImportedVideo[]): ImportSummary`.
- `toTrackRecord(track: DeezerTrack, matchedAt: Date): TrackRecord`.
- `importPlaylist(url, deps)` order: parse url (400 before any call) → YouTube (as phase 1) → `playlists.findBySource` → `kept` = its videos with `via: manual` → `matchVideos` → if ≥ 1 video was searched and **all** searched ones are `lookupFailed` → `AppError(upstream, 502, deezerUpstream)` → `tracks.upsertMany` → `playlists.upsert` → response from the stored playlist.
- `startServer`: `ensureIndexes(mongo.db())`, `createMongoStores(mongo.db())`, `createRedisStore(redis)`, `withYoutubeCache(createYoutubeClient(…), store)`, `withDeezerCache(createDeezerClient({ http, throttle: createThrottle({ minIntervalMs: DEEZER.minIntervalMs, now: Date.now, sleep }) }), store)`, `now: () => new Date()`.

- [ ] **Step 1: Write the failing tests** (route tests: supertest on `createApp` with `FakeYoutubeClient`, `FakeDeezerClient`, `FakePlaylistStore`, `FakeTrackStore`):
  - `markDuplicates`: `marks the second video of the same song as a duplicate`; `promotes a duplicate back to matched when its twin is gone`.
  - `matchVideos`: `reuses a kept manual match without searching`; `one Deezer failure marks only that video lookupFailed`.
  - routes:
    - `imports, matches and saves the playlist` → 200, body passes `importPlaylistResponseSchema`, `summary` `{ videos: 3, matched: 2, unmatched: 1, … }`, `FakeTrackStore.records` has the 2 ISRCs.
    - `a second import of the same playlist returns the same playlistId`.
    - `same song in two videos counts once` → `matched: 1, duplicates: 1`.
    - `502 UPSTREAM_ERROR naming Deezer when every lookup fails` → message equals `deezerUpstream`; nothing saved.
    - `an empty playlist imports with zero matches and no Deezer call`.
  - `playlists.int.test.ts` (real Mongo + Redis, `startServer` with a fake `fetch` that serves `youtube.fixtures` + `deezer.fixtures` bodies by host and counts calls): `imports against real mongo and redis`; `second import is served from cache` → fetch count unchanged, same `playlistId`.
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Implement. Keep `importPlaylist.ts` < 150 lines — `toAppError` can move to `import/importErrors.ts`.
- [ ] **Step 4:** `pnpm test && pnpm test:int` → PASS; lint/typecheck/knip clean.
- [ ] **Step 5: Manual proof.** `docker compose up -d`, `pnpm --filter server dev`, then `time curl -s -X POST localhost:4000/api/playlists/import -H 'content-type: application/json' -d '{"url":"<public playlist>"}' | jq '.summary, [.videos[] | select(.match.status != "matched") | {position, artist, title, status: .match.status}]'` twice → same summary; first run seconds, second well under 1s. `docker compose exec redis redis-cli --scan --pattern 'deezer:search:*' | wc -l` > 0.
- [ ] **Step 6:** Stage.

### Task 6: `POST /api/playlists/:id/tracks/manual`

**Files:**
- Modify (shared): `shared/src/schemas/playlist.schemas.ts`, `shared/src/types/playlist.types.ts`, `shared/src/consts/apiError.consts.ts` (`videoNotFound: 'VIDEO_NOT_FOUND'`, `noMatch: 'NO_MATCH'`), `shared/src/index.ts`
- Create: `server/src/import/manualMatch.ts`
- Modify: `server/src/routes/playlists.routes.ts`, `server/src/consts/apiError.consts.ts` (`videoNotFound: 'That video is not in this playlist'`, `noMatch: 'No Deezer track found for that artist and title'`), `server/src/consts/http.consts.ts` (`unprocessableEntity: 422`)
- Test: `server/src/import/manualMatch.test.ts`, `server/src/routes/playlists.routes.test.ts`

**Interfaces:**
- `manualMatchRequestSchema = z.object({ videoId: z.string().trim().min(1).max(20), artist: z.string().trim().min(1).max(200), title: z.string().trim().min(1).max(200) }).strict()`
- `manualMatchResponseSchema` (strict) `{ video: ImportedVideo; summary: ImportSummary }`; types `ManualMatchRequest`, `ManualMatchResponse`.
- `manualMatch(playlistId: string, request: ManualMatchRequest, deps: ImportDeps): Promise<ManualMatchResponse>` — playlist missing or malformed id → 404 `PLAYLIST_NOT_FOUND`; video not in it → 404 `VIDEO_NOT_FOUND`; `matchTrack({ artist, title, durationSec: video.durationSec }, deps.deezer, { allowSwap: false })` → `null` → 422 `NO_MATCH`; `DeezerError` → 502 `deezerUpstream`. Success → that video's match `{ status: matched, via: manual, score, track }`, `markDuplicates` over the playlist, `tracks.upsertMany([record])`, `playlists.upsert`. The video's parsed `artist`/`title` stay as YouTube gave them.

- [ ] **Step 1: Write the failing tests:**
  - `fixes an unmatched video and counts it` → 200, `video.match.via === 'manual'`, `summary.matched` +1, passes `manualMatchResponseSchema`.
  - `a re-import keeps the manual match` → manual fix, then import again with a Deezer fake that would now return nothing for that video → still `manual`, same `playlistId`.
  - `manual match to a song already in the playlist is a duplicate`.
  - `404 for a malformed playlist id, not 500`; `404 VIDEO_NOT_FOUND for a video not in the playlist`; `422 NO_MATCH when Deezer has nothing`; `400 VALIDATION for an empty artist`.
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `pnpm test` → PASS; lint/typecheck/knip clean.
- [ ] **Step 5: Manual proof.** Pick an unmatched video from the Task 5 run: `curl -s -X POST localhost:4000/api/playlists/<playlistId>/tracks/manual -H 'content-type: application/json' -d '{"videoId":"…","artist":"…","title":"…"}' | jq '.summary, .video.match'`.
- [ ] **Step 6:** Stage.

### Task 7: Import eval — Deezer match score, held-out run, CI

**Files:**
- Create: `server/evals/import/recordDeezer.ts`, `server/evals/import/replayDeezer.ts`, `server/evals/import/scoreMatch.ts`, `server/evals/datasets/import/deezer-searches.json`
- Modify: `server/evals/import/runImportEval.ts`, `server/evals/import/importEval.types.ts`, `server/evals/import/importEval.config.ts`, `server/evals/datasets/import/labels.json`, `server/evals/baselines/import.json`, `server/package.json` (`eval:record-deezer`: `tsx evals/import/recordDeezer.ts`), `knip.json` if the new entry isn't picked up, `.github/workflows/ci.yml` (`eval-free` actions → same `@v7` / `@v6` versions as the other jobs), `.claude/skills/run-evals/SKILL.md`
- Test: `scoreMatch.test.ts`, `replayDeezer.test.ts`

**Interfaces:**
- `deezer-searches.json`: `Record<string, unknown>` — `q` param → raw `/search` body.
- `replayDeezer(searches: Record<string, unknown>): { fetch: typeof fetch; missing: string[] }` — serves the body for the URL's `q`; an unknown `q` → 503 and the query pushed to `missing`. The runner fails with `N Deezer queries not recorded: run eval:record-deezer` if `missing` is non-empty.
- `recordDeezer.ts` — replays the YouTube recordings, runs the real `importPlaylist` with a **real** throttled Deezer client whose `fetch` captures `q` → body, merges into `deezer-searches.json`. No key needed; Claude can run it.
- `Label` gains `onDeezer?: boolean` (default `true`) and `acceptIsrcs?: string[]`.
- `scoreMatch(results: ImportedVideo[], labels: Label[]): MatchScore` where `MatchScore { songsOnDeezer: number; matchAccuracy: number; falseMatchRate: number; unmatchedRate: number; offCatalogMatched: number; byVia: Record<MatchVia, { count: number; correct: number }>; misses: Array<{ videoId; got: MatchedTrack | null; expected: ArtistTitlePair }> }`. A match is **correct** if its ISRC is in `acceptIsrcs`, or (no `acceptIsrcs`) its title minus bracketed text equals the label title minus bracketed text under `normalizeForCompare`, and its artist equals one `ARTIST_JOINERS` part of the label artist. `matchAccuracy` = correct / songsOnDeezer; `falseMatchRate` = wrong / matched (`duplicate` counts as matched); `unmatchedRate` = (unmatched + lookupFailed) / songsOnDeezer.
- `ImportBaseline` gains `matchAccuracy` (floor) and `falseMatchRate` (ceiling); the runner prints both tables and exits 1 if either is worse than the baseline.

- [ ] **Step 1: Write the failing tests:** `scoreMatch`: `counts a remastered title as the right song` (`Hurt - Remastered` vs `Hurt`); `counts a karaoke match as a false match`; `acceptIsrcs overrides name comparison`; `a match for an off-catalog song is a false match`; `unmatched songs lower accuracy but not the false-match rate`. `replayDeezer`: `serves the recorded body for a known query`; `lists an unknown query as missing`.
- [ ] **Step 2:** `pnpm test` → FAIL; implement; `pnpm test` → PASS.
- [ ] **Step 3: Held-out playlists first (Michael records, needs the YouTube key).** Before any tuning, Michael picks 2 new public playlists (~60 videos, mixed eras) and runs `pnpm --filter server eval:record -- <url>`. Claude labels them from raw title/channel/description (artist, title, `isSong`), as in phase 1. Michael reviews the rows.
- [ ] **Step 4: Record Deezer + label catalog.** `pnpm --filter server eval:record-deezer`. For every song Claude checks Deezer by hand (`curl` search) and sets `onDeezer: false` where the song isn't there, and `acceptIsrcs` only where name comparison would grade wrongly. Michael reviews.
- [ ] **Step 5: First run, no tuning.** `pnpm eval:free` → record the **held-out** numbers (match accuracy, false-match rate) for the gate and README, before touching anything.
- [ ] **Step 6: Tune.** Adjust `MATCH.minScore` / weights against the 5 phase-1 playlists only; every general fix gets a `matchTrack.fixture.json` case first (Task 3 style). Optimize false-match rate first: a wrong match is worse than an unmatched one (spec §2 anti-goal). Re-record Deezer if queries changed. Then `pnpm eval:free -- --save`, write `matchAccuracy` / `falseMatchRate` into `baselines/import.json`.
- [ ] **Step 7:** Update the `run-evals` skill (match metrics, `eval:record-deezer`, baseline fields). CI already runs `pnpm eval:free`; check it passes offline.
- [ ] **Step 8:** Stage.

### Task 8: Docs, gate, PR

**Files:**
- Modify: `README.md` (status → phase 2; import response example with `summary`; manual endpoint curl; match eval table with held-out + tuned numbers; Redis/Mongo collections used), `CLAUDE.md` (structure: `sources/deezer`, `cache/`, `db/` stores; commands: `eval:record-deezer`)

- [ ] **Step 1:** Update the docs (short, casual).
- [ ] **Step 2:** Full check: `pnpm install --frozen-lockfile && pnpm format:check && pnpm lint && pnpm knip && pnpm typecheck && pnpm test && pnpm test:int && pnpm eval:free` → all green.
- [ ] **Step 3:** Run the `phase-gate` skill: files, decisions (spec sections + the calls below), proof = Task 5 cold/warm curl + Task 6 curl + eval tables, 3 check questions. **Stop. Wait for "gate passed".**
- [ ] **Step 4 (after approval):** commits on `feat/phase-2-deezer-matching`, staged by name, each ending with the `Co-Authored-By` line:
  - `feat(server): redis cache store, hashing and request throttle`
  - `feat(server): deezer client with quota retry and cached sources`
  - `feat(server): deezer matcher with strict, loose and swapped search`
  - `feat(server): mongo stores for tracks and playlists`
  - `feat(server): match, dedupe and save on import`
  - `feat(server): manual track match endpoint`
  - `feat(evals): deezer match score and held-out playlists`
  - `docs: phase 2 readme and claude.md`
- [ ] **Step 5:** `pr-ready` skill → show title/body → on OK, `git push -u origin feat/phase-2-deezer-matching` and `gh pr create --base main`. Never merge.

## Calls made in this plan (check at the gate)

- Deezer release year and `/track/{id}` move to phase 3 enrichment; phase 2 makes search calls only.
- Preview URLs aren't stored (signed, expire within hours).
- A Deezer failure for one video doesn't fail the import (`lookupFailed`, retried on re-import); all failing → 502.
- Empty Deezer results cached 1 day, not 30.
- Manual matching still has to pass `minScore` — it guards typos, and a wrong manual match would feed wrong facts into cards.
- Mongo is tested through store interfaces (fakes in unit tests, real Mongo in `*.int.test.ts`) instead of adding `mongodb-memory-server`.
