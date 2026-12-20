# Phase 3 — Enrichment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `POST /api/playlists/:id/enrich` picks the quiz tracks (≤ 15) and fills each `tracks` document from four sources — MusicBrainz (first release date, writers, producers, cover/sample links), Deezer `/track/{id}` (release date), GetSongBPM (BPM + key), Wikipedia (song article extract), LRCLIB (lyrics → chorus) — and resolves one trusted release year. `GET /api/debug/tracks/:isrc` shows the enriched track and proves raw lyrics live only in Redis. Phase 2's deferred minors are fixed first.

**Architecture:** One thin client per source in `sources/<name>/`, each behind an interface with a fake, all through `fetchJson` (5s, 1 retry) and their own throttle. Pure mappers/pickers (`pickWikiArticle`, `extractChorus`, `resolveReleaseYear`, `parseMusicalKey`, `toCredits`) live in `enrich/` and carry most tests. `enrichTrack` runs the sources with `Promise.allSettled`, skips any source already `found` (or `notFound` < 7 days ago), and writes one `$set` per source to the track document — Mongo is the durable enrichment cache. Redis holds only raw lyrics (1h) and Wikipedia query results (30d).

**Tech Stack:** as phase 2. No new runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-12-16-playlist-quiz-design.md` (§4 rows BPM/lyrics/facts/credits, §6 step 5, §7 `tracks` + Redis keys, §9 source timeouts + MusicBrainz queue, §10 tests, §11 source failure, §12 row 3, §13 playlist size + release year, §14 chorus heuristic)

## Global Constraints

- Everything in phase 0–2 Global Constraints still holds (≤150 lines per source file, ESLint rules, placement, TDD, fakes not mocks, explicit staging, no commit before "gate passed", never read `.env*`, API keys never in errors/logs/recordings, `redactUrl` on any logged URL).
- Branch: `feat/phase-3-enrichment`, cut from `origin/main` (bring this plan file along). One PR.
- **Full lyrics are never persisted** (`.claude/rules/data-privacy.md`): raw text only in Redis `lyrics:raw:{isrc}` TTL 3600; Mongo gets `chorusQuote` (≤ 25 words) and the LRCLIB id. **Test fixtures use invented lyrics** — the repo is public; no real song lyrics in git.
- One shared User-Agent for every new source: `BeatSwipe/0.1 (portfolio project)` — generic, no personal info, no repo URL.
- Timeouts/retries (spec §9): all sources 5s + 1 retry on 5xx/network via `fetchJson`. Throttles: MusicBrainz `1100` ms (1 req/s + margin), Wikipedia `200` ms, GetSongBPM `250` ms, LRCLIB `100` ms, Deezer reuses its existing throttle.
- A source failing → that field stays missing and is retried on the next enrich; never fails the request (spec §11). Only "not found" is recorded (`notFound` + date).
- `GETSONGBPM_API_KEY` is **optional**: missing → the tempo source is skipped (no calls), everything else works. Michael gets a free key at getsongbpm.com/api — the form **requires a backlink before access**, so the README gets a "BPM data by GetSongBPM" link (Task 10 moves earlier: add it in Task 5) and the GitHub README URL is the backlink — then adds the line to `.env` and `.env.example` himself. The GetSongBPM credit link is phase 8 (frontend footer).
- English Wikipedia only; extract trimmed to `maxWikiExtractChars: 1400` (spec §8).

## Review Focus

1. **Lyrics leaking into Mongo, logs, errors or git** → track document holds only `chorusQuote` (≤ 25 words) + `lrclibId`; LRCLIB errors never echo the body; fixtures invented. → Task 7 + Task 8 tests.
2. **Wrong Wikipedia article** — the colour page for "Yellow", the band's page, a disambiguation page, another song with the same name → rejected unless the page title starts with the song title and the title or extract names the artist; disambiguation → `notFound`. A cover's search landing on the original's article ("Hurt" → Nine Inch Nails page that discusses Cash's cover) is **accepted**: it's the song's article. → Task 6 fixture cases.
3. **MusicBrainz throttling** (503 when > 1 req/s) or one source down → retried, then that source is left missing, the others still save, the request returns 200 with per-source status. → Task 3 + Task 8 tests.
4. **Reissue/compilation dates** (Avicii compilation, `Remastered 2011`) → MusicBrainz first-release-date wins; a later date elsewhere is a reissue, not a conflict; a source **earlier** than the chosen year by > 1 marks the year untrusted (excluded from year cards). → Task 4 tests.
5. **Enrich twice / two tabs at once** → second call makes zero external calls (everything `found`); concurrent writes touch different `enrichment.<source>` fields so neither wipes the other. → Task 8 tests + Task 2 int test.

---

### Task 1: Phase 2 deferred minors

Branch first: `git fetch && git switch -c feat/phase-3-enrichment origin/main`.

**Files:**
- Modify: `server/src/import/importPlaylist.ts` (+ `matchVideos.ts`), `server/src/import/scoreCandidate.ts`, `server/src/consts/match.consts.ts` (or wherever `FEAT_GROUP_PATTERN` lives), `server/src/cache/createRedisStore.ts`, `server/src/config/cache.config.ts`, `server/evals/import/recordDeezer.ts`, `server/src/import/manualMatch.ts`, `server/src/types/store.types.ts`, `server/src/db/createMongoStores.ts`, `server/src/db/FakePlaylistStore.ts`
- Test: next to each; `server/src/routes/playlists.routes.test.ts`; `server/src/db/mongoStores.int.test.ts`

**Interfaces:**
- `matchVideos(videos, deezer, kept, previous: Map<string, VideoMatch>)` — a video whose new result is `lookupFailed` and whose `previous` match was `matched`/`duplicate` keeps the previous match (then `markDuplicates`). `importPlaylist` builds `previous` from the stored playlist.
- `scoreCandidate`: an artist part shorter than `MATCH.minArtistPartChars: 3` (after `normalizeForCompare`) is not used for the per-part max — only the whole credit is.
- `FEAT_GROUP_PATTERN` becomes non-global, or every user gets a fresh `RegExp` — no shared `lastIndex`.
- `createRedisStore(redis, options: { timeoutMs: number })` — `get`/`set` reject after `CACHE.redisTimeoutMs: 500` (then `readThrough` treats it as a miss). Use `withTimeout` from `async.utils` if it exists there, else add it.
- `PlaylistStore.setVideoMatch(id: string, videoId: string, match: VideoMatch): Promise<StoredPlaylist | null>` — atomic positional update (`videos.videoId` filter, `$set: { 'videos.$.match': match }`). `manualMatch` uses it, then re-runs `markDuplicates` via a second `setVideoMatch` only for videos whose status changed. `importPlaylist` re-reads manual matches right before `upsert` (shrinks the race window; full fix documented as known gap).
- `recordDeezer.ts` writes `deezer-searches.json` after each playlist (merge), so a crash keeps earlier work.

- [ ] **Step 1: Write the failing tests:**
  - `matchVideos`: `a deezer failure on re-import keeps the earlier match`.
  - `scoreCandidate`: `a two-letter artist part does not earn full artist credit` (`DJ & Someone` vs candidate artist `DJ Snake` scores below `minScore` on artist alone).
  - `FEAT_GROUP_PATTERN`: `strips the feat credit on every call, not every other call` (run the stripper 3× on the same title).
  - `createRedisStore` (unit, fake client whose `get` never resolves, fake timers): `a hung redis get counts as a miss after 500ms`.
  - routes: `imports when every cache call fails` (`FakeKeyValueStore.failing = true` behind `withDeezerCache`/`withYoutubeCache` in `createApp` deps) → 200.
  - int: `setVideoMatch changes one video and leaves the rest`.
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `pnpm test && pnpm test:int && pnpm eval:free` → PASS (match baseline unchanged or better; report any change); lint/typecheck/knip clean.
- [ ] **Step 5:** Stage by name.

### Task 2: Enrichment shapes, track store, request headers

**Files:**
- Create: `server/src/types/enrich.types.ts`, `server/src/consts/enrich.consts.ts`, `server/src/config/enrich.config.ts`, `server/src/config/userAgent.config.ts`
- Modify: `server/src/sources/http/fetchJson.ts`, `server/src/types/http.types.ts`, `server/src/types/store.types.ts`, `server/src/db/createMongoStores.ts`, `server/src/db/FakeTrackStore.ts`
- Test: `fetchJson.test.ts`, `server/src/db/mongoStores.int.test.ts`

**Interfaces:**
- `fetchJson(url, deps, label, init?: { headers?: Record<string, string> })` — passes headers through; existing callers unchanged.
- `USER_AGENT = 'BeatSwipe/0.1 (portfolio project)'`.
- `ENRICH_SOURCE = { musicbrainz: 'musicbrainz', deezerRelease: 'deezerRelease', tempo: 'tempo', wikipedia: 'wikipedia', lyrics: 'lyrics' }`, type `EnrichSource`.
- `ENRICH = { maxQuizTracks: 15, notFoundRetryDays: 7, maxWikiExtractChars: 1400, maxChorusQuoteWords: 25, yearConflictTolerance: 1 }`.
- `type SourceResult<T> = { status: 'found'; at: Date; data: T } | { status: 'notFound'; at: Date }`.
- Data per source:
  - `MbData { recordingId: string; firstReleaseDate: string | null; writers: string[]; producers: string[]; isCover: boolean; basedOn: string[] }`
  - `DeezerReleaseData { releaseDate: string }`
  - `TempoData { bpm: number; key: MusicalKey | null }`, `MusicalKey { tonic: string; mode: 'major' | 'minor' }` (tonic uses `#`, e.g. `C#`, never `♯`/flats — flats converted)
  - `WikiData { pageTitle: string; url: string; extract: string }`
  - `LyricsData { lrclibId: number; instrumental: boolean; chorusQuote: string | null }`
- `interface TrackEnrichment { musicbrainz?: SourceResult<MbData>; deezerRelease?: SourceResult<DeezerReleaseData>; tempo?: SourceResult<TempoData>; wikipedia?: SourceResult<WikiData>; lyrics?: SourceResult<LyricsData> }`
- `ReleaseYear { year: number | null; trusted: boolean }`.
- `TrackRecord` gains optional `enrichment?: TrackEnrichment` and `releaseYear?: ReleaseYear` (stays assignable from `toTrackRecord`).
- `TrackStore` gains `findMany(isrcs: string[]): Promise<TrackRecord[]>` and `saveEnrichment(isrc: string, patch: { source: EnrichSource; result: SourceResult<unknown> } | { releaseYear: ReleaseYear }): Promise<void>` — `$set` on `enrichment.<source>` / `releaseYear` only.

- [ ] **Step 1: Write the failing tests:**
  - `fetchJson`: `sends the given headers` (fake fetch records `init.headers['user-agent']`).
  - int: `saving two sources separately keeps both`; `a re-import upsert keeps enrichment` (`upsertMany` after `saveEnrichment` → `enrichment` still there); `findMany returns only known isrcs`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** `pnpm test && pnpm test:int` → PASS; lint/typecheck/knip clean. **Step 5:** Stage.

### Task 3: MusicBrainz client + credits mapping

**Files:**
- Create: `server/src/config/musicbrainz.config.ts`, `server/src/types/musicbrainz.types.ts`, `server/src/sources/musicbrainz/createMusicbrainzClient.ts`, `musicbrainz.schemas.ts`, `MusicbrainzError.ts`, `FakeMusicbrainzClient.ts`, `musicbrainz.fixtures.ts`, `server/src/enrich/toCredits.ts`
- Test: `createMusicbrainzClient.test.ts`, `server/src/enrich/toCredits.test.ts`

**Interfaces:**
- `MUSICBRAINZ = { baseUrl: 'https://musicbrainz.org/ws/2', minIntervalMs: 1100 }`.
- `interface MusicbrainzClient { lookupIsrc(isrc: string): Promise<MbRecordingRef[]>; getRecording(id: string): Promise<MbRecording> }` — `MbRecordingRef { id; title; lengthMs: number | null; firstReleaseDate: string | null }`; `MbRecording` = the parsed (non-strict Zod) body of `GET /recording/{id}?inc=artist-rels+work-rels+work-level-rels+artist-credits&fmt=json`.
- `lookupIsrc`: `GET /isrc/{isrc}?fmt=json`; **404 → `[]`**; other non-2xx / bad body → `MusicbrainzError('musicbrainz lookup failed')`. Every call inside the throttle, header `user-agent: USER_AGENT`.
- `pickRecording(refs: MbRecordingRef[], durationSec: number): MbRecordingRef | null` (in `toCredits.ts`) — closest `lengthMs` to `durationSec`; refs without length rank last; `[]` → `null`.
- `toCredits(recording: MbRecording, ref: MbRecordingRef): MbData` — `producers` = recording rels `type: producer` artist names; `writers` = work-level rels `writer | composer | lyricist` artist names (deduped, order kept); `isCover` = the `performance` rel has attribute `cover`; `basedOn` = titles of work rels `based on`; `firstReleaseDate` from the ref.

Fixtures: trimmed real bodies (Claude records with `curl` — public, no key, 1 req/s): ISRC `GBDUW0000059` (Daft Punk, writers incl. Edwin Birdsong, `based on` rels), one cover (Johnny Cash "Hurt", `cover` attribute), one ISRC with 2 recordings of different lengths.

- [ ] **Step 1: Write the failing tests:**
  - client: `maps an isrc lookup to recording refs`; `an unknown isrc is an empty list, not an error` (404); `retries once on 503 then fails with MusicbrainzError`; `sends the app user agent`; `spaces calls through the throttle` (counting throttle); `error message has no isrc in it`.
  - `toCredits`: `lists writers from the work and producers from the recording`; `marks a cover recording`; `lists sampled works under basedOn`; `dedupes a writer credited twice`.
  - `pickRecording`: `picks the recording closest in length`; `null for no recordings`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS + lint/typecheck/knip. **Step 5:** Stage.

### Task 4: Deezer release date + release year resolver

**Files:**
- Modify: `server/src/types/deezer.types.ts`, `server/src/sources/deezer/createDeezerClient.ts`, `deezer.schemas.ts`, `FakeDeezerClient.ts`, `deezer.fixtures.ts`
- Create: `server/src/enrich/resolveReleaseYear.ts`
- Test: `createDeezerClient.test.ts`, `server/src/enrich/resolveReleaseYear.test.ts`

**Interfaces:**
- `DeezerClient.getTrack(deezerId: number): Promise<{ releaseDate: string | null }>` — `GET /track/{id}`, same throttle + quota retry; `release_date` `'0000-00-00'` or missing → `null`; error body code `800` (no data) → `null`. Not cached in Redis (result goes to Mongo). `withDeezerCache` passes `getTrack` through. Keep `createDeezerClient.ts` < 150 lines — move shared request/quota logic to `deezerRequest.ts` if needed.
- `resolveReleaseYear(years: { musicbrainz: number | null; deezer: number | null; youtube: number | null }): ReleaseYear` — chosen = first non-null of musicbrainz → deezer → youtube; none → `{ year: null, trusted: false }`; `trusted` is false when any other source is **earlier** than chosen by more than `yearConflictTolerance`; later years never untrust (reissues).
- `yearOf(date: string | null): number | null` — first 4 digits, `null` if not a 4-digit year ≥ 1900.

- [ ] **Step 1: Write the failing tests:**
  - client: `reads the release date of a track`; `no date is null, not an error`; `retries once after the quota error`.
  - `resolveReleaseYear`: `musicbrainz year wins over a compilation year` (`2011, 2016, null` → `2011`, trusted); `a later reissue year does not untrust` (`1994, 2011, 2011`); `an earlier year elsewhere untrusts` (`2005, 1999, null` → `2005`, untrusted); `one year apart is fine`; `falls back to youtube when nothing else has a year`; `no year at all`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Stage.

### Task 5: GetSongBPM client + key parsing

**Files:**
- Create: `server/src/config/getsongbpm.config.ts`, `server/src/types/getsongbpm.types.ts`, `server/src/sources/getsongbpm/createGetsongbpmClient.ts`, `getsongbpm.schemas.ts`, `GetsongbpmError.ts`, `FakeGetsongbpmClient.ts`, `getsongbpm.fixtures.ts`, `server/src/enrich/parseMusicalKey.ts`, `server/src/enrich/pickTempoMatch.ts`
- Modify: `server/src/schemas/env.schemas.ts` (`GETSONGBPM_API_KEY: z.string().trim().min(1).optional()` → `getsongbpmApiKey: string | null`), `server/src/types/env.types.ts`, `loadEnv.test.ts`
- Test: next to each new file

**Interfaces:**
- `GETSONGBPM = { baseUrl: 'https://api.getsong.co', minIntervalMs: 250 }`.
- `interface GetsongbpmClient { search(artist: string, title: string): Promise<GsbSong[]> }`, `GsbSong { id: string; title: string; artist: string; tempo: number | null; keyOf: string | null }`. URL: `/search/?type=both&lookup=song:<title> artist:<artist>` (encoded); the key goes in the **`X-API-KEY` header**, never the URL. Limit 3000 req/h (over → key blocked 1h); the 250ms throttle stays far below. A "no result" body → `[]`. Non-2xx/bad body → `GetsongbpmError('getsongbpm search failed')` — message and `logDetail` never contain the URL (it carries the key).
- `pickTempoMatch(wanted: { artist: string; title: string }, songs: GsbSong[]): GsbSong | null` — `similarity(title)` ≥ `0.85` **and** artist similarity ≥ `0.8` (whole credit or one `ARTIST_JOINERS` part), with `tempo` > 0; best combined score.
- `parseMusicalKey(raw: string | null): MusicalKey | null` — accepts `C`, `Em`, `F#m`, `F♯m`, `Bb`, `B♭m`, `A minor`; flats → sharps (`Bb` → `A#`); unparseable → `null`.

Fixtures: **Michael** runs one search with his key and saves the body — `curl -s -H "X-API-KEY: $GETSONGBPM_API_KEY" "https://api.getsong.co/search/?type=both&lookup=song:yellow%20artist:coldplay" > /tmp/gsb.json` — and a no-result search. Claude builds the schema from those bodies (checks no key in them) and slims them into `getsongbpm.fixtures.ts`.

- [ ] **Step 1: Write the failing tests:**
  - env: `tempo key is optional`; `blank tempo key counts as missing`.
  - client: `sends the key in the X-API-KEY header, not the url`; `maps a search hit`; `a no-result body is an empty list`; `error message never contains the api key` (key `secret123` absent from `message`, `cause` chain and `logDetail`).
  - `pickTempoMatch`: `rejects the same title by another artist`; `rejects a song with no tempo`; `accepts one artist of a duo credit`.
  - `parseMusicalKey`: `it.each` over the forms above + `unparseable is null`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Stage.

### Task 6: Wikipedia client + article pick

**Files:**
- Create: `server/src/config/wikipedia.config.ts`, `server/src/types/wikipedia.types.ts`, `server/src/sources/wikipedia/createWikipediaClient.ts`, `wikipedia.schemas.ts`, `WikipediaError.ts`, `FakeWikipediaClient.ts`, `wikipedia.fixtures.ts`, `withWikipediaCache.ts`, `server/src/enrich/pickWikiArticle.ts`
- Modify: `server/src/cache/cacheKeys.ts` (`wikiSearchKey(query)` → `wiki:<hashKey(query)>`), `server/src/config/cache.config.ts` (`wikiSearch: 2_592_000`)
- Test: next to each

**Interfaces:**
- `WIKIPEDIA = { apiUrl: 'https://en.wikipedia.org/w/api.php', searchLimit: 5, minIntervalMs: 200 }`.
- `interface WikipediaClient { search(query: string): Promise<WikiPage[]> }`, `WikiPage { index: number; title: string; url: string; extract: string; isDisambiguation: boolean }`. One call: `action=query&generator=search&gsrsearch=<q>&gsrlimit=5&prop=extracts|info|pageprops&exintro=1&explaintext=1&inprop=url&ppprop=disambiguation&redirects=1&format=json&formatversion=2`; no `query` key → `[]`; sorted by `index`.
- `withWikipediaCache(client, store)` — `readThrough`, ttl `wikiSearch` (empty results too — Wikipedia changes slowly).
- `songWikiQuery(artist: string, title: string): string` → `<title> <artist> song` (title with bracketed text stripped).
- `pickWikiArticle(wanted: { artist: string; title: string }, pages: WikiPage[]): WikiData | null` — first page (by index) that is not a disambiguation, whose title minus a trailing `(…)` equals the wanted title under `normalizeForCompare`, and whose title qualifier or extract contains the artist (any `ARTIST_JOINERS` part, `normalizeForCompare`). Extract cut to `maxWikiExtractChars` at the last sentence end before the limit.

Fixtures: trimmed real responses (public, `curl` with the UA): `Yellow Coldplay song` (song first), `Hurt Johnny Cash song` (NIN article first), one query that returns only the band page, one disambiguation.

- [ ] **Step 1: Write the failing tests:**
  - client: `maps search pages in rank order`; `no results is an empty list`; `sends the app user agent`.
  - `withWikipediaCache`: `second identical search makes no call`.
  - `pickWikiArticle`: `picks the song article`; `skips the band article`; `accepts the original's article for a cover` (Hurt / Johnny Cash → NIN page, extract mentions Cash); `rejects a same-name song by another artist`; `rejects a disambiguation page`; `cuts a long extract at a sentence end within 1400 chars`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Stage.

### Task 7: LRCLIB client, raw-lyrics cache, chorus extraction

**Files:**
- Create: `server/src/config/lrclib.config.ts`, `server/src/types/lrclib.types.ts`, `server/src/sources/lrclib/createLrclibClient.ts`, `lrclib.schemas.ts`, `LrclibError.ts`, `FakeLrclibClient.ts`, `lrclib.fixtures.ts`, `server/src/enrich/extractChorus.ts`, `server/src/enrich/rawLyricsCache.ts`
- Modify: `server/src/cache/cacheKeys.ts` (`rawLyricsKey(isrc)` → `lyrics:raw:<isrc>`), `server/src/config/cache.config.ts` (`rawLyrics: 3_600`)
- Test: next to each

**Interfaces:**
- `LRCLIB = { baseUrl: 'https://lrclib.net/api', minIntervalMs: 100, durationToleranceSec: 2 }`.
- `interface LrclibClient { find(wanted: { artist: string; title: string; album: string; durationSec: number }): Promise<LrclibLyrics | null>; getById(id: number): Promise<LrclibLyrics | null> }`, `LrclibLyrics { id: number; instrumental: boolean; plainLyrics: string | null }`. `find`: `GET /get?artist_name&track_name&album_name&duration`; 404 → `GET /search?artist_name&track_name` and take the first with `|duration − durationSec| ≤ 2`; none → `null`. Errors → `LrclibError('lrclib lookup failed')` — never the body.
- `extractChorus(lyrics: string): string | null` — stanzas = blocks split on blank lines, compared after `normalizeForCompare`; chorus = the stanza (≥ 2 lines) that repeats most (≥ 2 times), ties → earliest; none repeat → the longest run of ≥ 2 consecutive lines that appears ≥ 2 times; else `null`. Returns the stanza's original text.
- `toChorusQuote(chorus: string | null): string | null` — first `maxChorusQuoteWords` (25) words, lines joined with ` / `.
- `rawLyricsCache(store: KeyValueStore): { save(isrc: string, lyrics: string): Promise<void>; load(isrc: string): Promise<string | null> }` — TTL `rawLyrics`; store failures swallowed (save) / miss (load). Phase 5's lyric tools refetch by `lrclibId` on a miss.

Fixtures: **invented lyrics only** (e.g. a made-up song with a repeated 4-line chorus); LRCLIB bodies shaped like the real one with invented `plainLyrics`.

- [ ] **Step 1: Write the failing tests:**
  - client: `exact match by artist, title, album and duration`; `falls back to search within 2 seconds`; `nothing within 2 seconds is null`; `instrumental track has no lyrics`; `error message has no lyrics in it`.
  - `extractChorus`: `picks the stanza that repeats most`; `ignores case and punctuation when comparing stanzas`; `finds a repeated line run when stanzas differ`; `null when nothing repeats`.
  - `toChorusQuote`: `cuts at 25 words`.
  - `rawLyricsCache`: `stores raw lyrics for one hour`; `a redis failure does not throw`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Stage.

### Task 8: `enrichTrack`, quiz-track pick, routes, wiring

**Files:**
- Create: `server/src/enrich/enrichTrack.ts`, `server/src/enrich/enrichSources.ts` (one small runner per source), `server/src/enrich/pickQuizTracks.ts`, `server/src/enrich/enrichPlaylist.ts`, `server/src/enrich/fakeEnrichDeps.ts`, `server/src/routes/enrich.routes.ts`, `server/src/routes/debug.routes.ts`
- Create (shared): `shared/src/schemas/enrich.schemas.ts`, `shared/src/types/enrich.types.ts`, `shared/src/consts/enrich.consts.ts` (`SOURCE_OUTCOME = { found, notFound, failed, skipped, cached }`); re-export from `shared/src/index.ts`
- Modify: `server/src/types/app.types.ts`, `server/src/app/createApp.ts`, `server/src/app/startServer.ts` (+ split a `buildEnrichDeps.ts` next to it to stay < 150 lines)
- Test: `enrichTrack.test.ts`, `pickQuizTracks.test.ts`, `server/src/routes/enrich.routes.test.ts`, `server/src/routes/enrich.int.test.ts`; `startServer.test.ts` updated

**Interfaces:**
- `EnrichDeps { musicbrainz: MusicbrainzClient; deezer: DeezerClient; tempo: GetsongbpmClient | null; wikipedia: WikipediaClient; lrclib: LrclibClient; lyricsCache: ReturnType<typeof rawLyricsCache>; tracks: TrackStore; playlists: PlaylistStore; now: () => Date }`; `AppDeps.enrichDeps: EnrichDeps`, `AppDeps.debugRoutes: boolean` (`nodeEnv !== 'production'`).
- `pickQuizTracks(videos: ImportedVideo[], max = ENRICH.maxQuizTracks): ImportedVideo[]` — `matched` only (no duplicates); sort by `score` desc then `position`; take `max`; return in `position` order (spec §13).
- `needsFetch(result: SourceResult<unknown> | undefined, now: Date): boolean` — missing → true; `found` → false; `notFound` older than `notFoundRetryDays` → true.
- `enrichTrack(track: TrackRecord, youtubeYear: number | null, deps: EnrichDeps): Promise<Record<EnrichSource, SourceOutcome>>` — the 5 sources concurrently (`Promise.allSettled`); each: skip if `!needsFetch` (`cached`), `tempo: null` → `skipped`; fetch → map → `saveEnrichment` (`found`/`notFound`); a throw → `failed`, nothing saved. Lyrics: save raw text via `lyricsCache.save`, store only `LyricsData`. After all settle: `resolveReleaseYear` from the stored + new results → `saveEnrichment({ releaseYear })`.
- `enrichPlaylist(playlistId: string, deps: EnrichDeps): Promise<EnrichPlaylistResponse>` — 404 `PLAYLIST_NOT_FOUND` as in `manualMatch`; `pickQuizTracks` → `tracks.findMany` → `enrichTrack` for each concurrently (throttles space the calls).
- Shared `enrichPlaylistResponseSchema` (strict) `{ playlistId: string; tracks: Array<{ trackNumber: number; isrc: string; artist: string; title: string; sources: Record<EnrichSource, SourceOutcome>; releaseYear: ReleaseYear }> }` — `trackNumber` 1..n in playlist order. (`ENRICH_SOURCE` and `ReleaseYear` move to `shared` if the schema needs them; server re-uses them.)
- Routes: `POST /api/playlists/:id/enrich` → `enrichPlaylist`. `GET /api/debug/tracks/:isrc` (mounted only when `debugRoutes`) → `{ track: TrackRecord; rawLyricsCached: boolean }`; unknown ISRC → 404 `TRACK_NOT_FOUND` (add to shared + server error consts).

- [ ] **Step 1: Write the failing tests** (fakes for every client; `FakeTrackStore`, `FakeKeyValueStore`):
  - `pickQuizTracks`: `takes the 15 best matches and keeps playlist order`; `skips duplicates and unmatched videos`.
  - `enrichTrack`: `fills every source and resolves the year`; `a second run makes no external calls` (every fake records 0 new calls; outcomes all `cached`); `one failing source leaves the others saved` (MusicBrainz fake throws → `failed`, wiki/lyrics `found`, no `enrichment.musicbrainz`); `retries a not-found source after 7 days`; `skips tempo without an api key`; `saves raw lyrics to redis and only the quote to mongo` (stored track JSON does not contain a line from the fixture's verses; `chorusQuote` ≤ 25 words).
  - routes: `enriches the quiz tracks and reports each source` → 200, passes `enrichPlaylistResponseSchema`; `404 for an unknown playlist`; `debug route shows the track and whether lyrics are cached`; `debug route is absent in production` → 404 from `notFoundHandler`.
  - `enrich.int.test.ts` (real Mongo + Redis, fake `fetch` serving recorded bodies by host): `enrichment lands in mongo and raw lyrics only in redis` → Mongo doc has `enrichment.lyrics.data.chorusQuote`, no `plainLyrics` anywhere in the doc; `redis TTL lyrics:raw:<isrc>` in `(0, 3600]`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** `pnpm test && pnpm test:int` → PASS; lint/typecheck/knip clean.
- [ ] **Step 5: Manual proof.** `docker compose up -d`, `pnpm --filter server dev`; import a playlist (phase 2 curl), then `time curl -s -X POST localhost:4000/api/playlists/<id>/enrich | jq '.tracks[] | {trackNumber, title, sources, releaseYear}'` twice → cold run up to ~35s (MusicBrainz 2 calls × 15 at 1/s), second run all `cached`, < 1s. `curl -s localhost:4000/api/debug/tracks/<isrc> | jq` → enrichment + `rawLyricsCached: true`. `docker compose exec redis redis-cli TTL lyrics:raw:<isrc>` ≤ 3600; `docker compose exec mongo mongosh beatswipe --quiet --eval 'db.tracks.findOne({_id:"<isrc>"}).enrichment.lyrics'` → quote + id only.
- [ ] **Step 6:** Stage.

### Task 9: Enrichment coverage eval (live, manual)

**Files:**
- Create: `server/evals/enrich/runEnrichEval.ts`, `server/evals/enrich/scoreCoverage.ts`, `server/evals/datasets/enrich/wiki-labels.json`
- Modify: `server/package.json` (`eval:enrich`: `tsx evals/enrich/runEnrichEval.ts`), `knip.json` if needed, `.claude/skills/run-evals/SKILL.md`
- Test: `scoreCoverage.test.ts`

**Interfaces:**
- `runEnrichEval` — replays the recorded YouTube + Deezer data for the 7 eval playlists (no YouTube key), takes each playlist's `pickQuizTracks`, runs `enrichTrack` against the **real** public sources with an in-memory `FakeTrackStore` (GetSongBPM only if the key is set), writes `evals/results/<date>-enrich.json`. Not in CI (live network); no baseline gate.
- `scoreCoverage(results): EnrichCoverage` — per source: `found / notFound / failed` rates over tracks; `trustedYearRate`; `chorusFoundRate`; `wikiPrecision` over `wiki-labels.json` (`Record<isrc, pageTitle | null>`).
- `wiki-labels.json`: ~30 tracks across the playlists, Claude labels the right article (or `null`) by hand from Wikipedia; Michael reviews.

- [ ] **Step 1: Write the failing tests:** `scoreCoverage`: `counts found, not found and failed per source`; `wiki precision counts a wrong article and a missed one separately`.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Label `wiki-labels.json`; Michael reviews.
- [ ] **Step 4:** `pnpm --filter server eval:enrich` → record coverage numbers for the gate and README. If wiki precision < 0.9 or chorus rate < 0.6, look at misses and add `pickWikiArticle` / `extractChorus` fixture cases first (invented lyrics), then fix. Report every change.
- [ ] **Step 5:** Update the `run-evals` skill. Stage.

### Task 10: Docs, gate, PR

**Files:**
- Modify: `README.md` (status → phase 3; enrich + debug curls; sources table with User-Agent/throttle; coverage eval numbers; GetSongBPM key note), `CLAUDE.md` (structure: `sources/musicbrainz|getsongbpm|wikipedia|lrclib`, `enrich/`; commands: `eval:enrich`)

- [ ] **Step 1:** Update the docs (short, casual).
- [ ] **Step 2:** `pnpm install --frozen-lockfile && pnpm format:check && pnpm lint && pnpm knip && pnpm typecheck && pnpm test && pnpm test:int && pnpm eval:free` → all green.
- [ ] **Step 3:** `phase-gate` skill: files, decisions (spec sections + calls below), proof = Task 8 cold/warm curls + debug route + Redis TTL + Mongo doc + coverage table, 3 check questions. **Stop. Wait for "gate passed".**
- [ ] **Step 4 (after approval):** commits on `feat/phase-3-enrichment`, staged by name, each ending with the `Co-Authored-By` line:
  - `fix(server): phase 2 follow-ups (re-import, redis timeout, manual race)`
  - `feat(server): enrichment shapes, track store and request headers`
  - `feat(server): musicbrainz client and credits`
  - `feat(server): deezer release date and release year resolver`
  - `feat(server): getsongbpm client and key parsing`
  - `feat(server): wikipedia client and article pick`
  - `feat(server): lrclib client and chorus extraction`
  - `feat(server): enrich endpoint and debug track route`
  - `feat(evals): enrichment coverage eval`
  - `docs: phase 3 readme and claude.md`
- [ ] **Step 5:** `pr-ready` skill → show title/body → on OK, `git push -u origin feat/phase-3-enrichment` and `gh pr create --base main`. Never merge.

## Calls made in this plan (check at the gate)

- **Mongo is the enrichment cache** (per-source `found`/`notFound` + date). Redis only for raw lyrics (privacy rule) and Wikipedia searches (phase 5's `search_wikipedia` tool reuses them). Spec §7's `bpmkey:{isrc}` Redis key dropped — the value already lives in `tracks`.
- **Release year:** a later year elsewhere is a reissue, not a conflict; only an **earlier** year (> 1 apart) untrusts. Spec §13 says "disagree by more than 1 year" — read literally it would drop most compilation-matched tracks (the Avicii case).
- **MusicBrainz: 2 calls per track** (ISRC lookup + recording with work rels). No label (needs a third, release-level call) and no "how many covers exist" count (work recordings list, 100+ rels). Cover/sample = this recording's `cover` attribute + `based on` works.
- **FreqBlog fallback for BPM deferred** — no documented public API found; revisit if GetSongBPM coverage in the eval is poor.
- **Lyric theme tags deferred to phase 5** (Claude can tag them; deterministic tagging would be guesswork).
- **Enrich is its own endpoint** for now; phase 4's `/generate` will call `enrichPlaylist` first. Cold ≈ 30–35s for 15 new tracks, warm instant.
- Wikipedia extract persisted in Mongo (CC BY-SA text, URL kept for attribution).
- **Covers keep the original song's article** when it has a section on the cover (Smooth Criminal/Alien Ant Farm, Little Wing/SRV, Cocaine/Clapton); `wiki-labels.json` labels them so. Phase 4 card catalog must say: for covers (MusicBrainz `isCover`/`basedOn`), the article's facts back only cover-type cards, never chart/release facts about the cover.
- Manual-vs-re-import race: narrowed (atomic `setVideoMatch` + late re-read of manual matches), not closed. A versioned compare-and-set is the full fix if it ever bites.
