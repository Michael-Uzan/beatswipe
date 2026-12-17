# Phase 1 — YouTube Import + Title Parser Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `POST /api/playlists/import { url }` fetches a public YouTube / YouTube Music playlist (first 50 videos) and returns each video with a deterministically parsed artist / title / release year. A ~60-title fixture drives the parser, and an offline import eval over recorded real playlists starts, with a CI job guarding its baseline. The phase 0 review minors get fixed along the way.

**Architecture:** `sources/youtube/` is a thin client behind a `YoutubeClient` interface (one method, two API calls, Zod-checked responses) built on a shared `fetchJson` helper (5s timeout, 1 retry on 5xx/network, injected `fetch` + `sleep`). `import/` holds pure functions: playlist URL → id, title parsing in the spec §6.1 rule order, and `importPlaylist` which glues client + parser. The route validates the body with a shared Zod schema and maps domain failures to the shared error shape through a new `AppError`. No Deezer, no Mongo writes, no Redis cache yet (phase 2).

**Tech Stack:** as phase 0 (Node 22, Express 5, Zod 4, Vitest + supertest, tsx). No new runtime dependencies: native `fetch`, `AbortSignal.timeout`.

**Spec:** `docs/superpowers/specs/2026-12-16-playlist-quiz-design.md` (§4 YouTube row, §5 adapter pattern, §6 step 1–2, §6.1, §9 source timeouts, §10 title-parser tests + import eval + `eval-free` CI job, §12 row 1, §13 playlist size)

## Global Constraints

- Everything in phase 0's Global Constraints still holds (file sizes, ESLint rules, placement, TDD, fakes, staging, no commit before "gate passed", never read `.env` or `.env.*`).
- Branch: `feat/phase-1-youtube-import`, cut from `origin/main`. One PR for the whole phase.
- Import reads **only the first page: `maxResults=50`**, ignores `nextPageToken` (§13). ~2 quota units per import (`playlistItems` + `videos`).
- YouTube calls: **5s timeout** (`AbortSignal.timeout`), **1 retry on 5xx/network**, small backoff (config `retryDelayMs: 300`). Tests never really sleep or wait.
- The API key goes only in the request URL. It never appears in an error message, log line, response body or recording.
- Title cleanup is deterministic code, no AI. Noise patterns and separators live in `consts/`.
- English songs only; no Hebrew handling.
- `.env.example` matches the deny rule, so Claude can't open it: **Michael adds `YOUTUBE_API_KEY=` to `.env.example` and a real key to `.env`.**
- Fixture and eval titles must be real YouTube titles/channels/descriptions (copied, not invented), so the parser is tuned to reality.

## Review Focus

1. **Unsupported links** — a single-video URL with no `list=`, `WL`/`LL` (Watch Later / Liked, always private), `RD…` auto-mixes (not readable via the API), a non-YouTube host with `list=`, surrounding whitespace → 400 `VALIDATION` with a message saying what link is expected, and no YouTube call. → Task 2 + Task 5 tests.
2. **Private / deleted videos inside a public playlist** → listed in `unavailable`, the rest still imported; an all-unavailable playlist → 200 with `videos: []` (the 10-match minimum is phase 2's job). → Task 4 + Task 5 tests.
3. **YouTube says no** — private/missing playlist (404) → 404 `PLAYLIST_NOT_FOUND`; quota/key errors (403/400) and malformed responses → 502 `UPSTREAM_ERROR`; in every case the API key is absent from the body and the thrown message. → Task 4 + Task 5 tests.
4. **A title that is only noise** (`"Official Video"`, `"[HD]"`) → parser falls back to the raw title, never returns an empty title. → Task 3 fixture.
5. **Unicode punctuation** — `–` `—` `｜` separators, curly quotes `“Title”`, extra spaces → split as if ASCII. → Task 3 fixture.

---

### Task 1: Phase 0 follow-ups

Branch first: `git fetch && git switch -c feat/phase-1-youtube-import origin/main`.

**Files:**
- Modify: `server/src/app/startServer.ts`, `server/src/app/errorHandler.ts`, `server/src/index.ts`, `server/src/utils/redactUrl.utils.ts`, `.claude/settings.json`
- Create: `server/src/utils/errors.utils.ts`
- Test: `server/src/app/startServer.test.ts`, `server/src/app/errorHandler.test.ts`, `server/src/utils/redactUrl.utils.test.ts`, `server/src/utils/errors.utils.test.ts`

**Interfaces:**
- Produces: `describeError(error: unknown): string` — `error.message`, plus ` [<cause.name>: <cause.code>]` (or ` [<cause.name>]` without a code) when `error.cause` is an `Error`. Never includes `cause.message` (driver messages can carry hosts or credentials). Non-`Error` → `String(error)`.
- `connectOrExplain` throws `new Error(msg, { cause: error })`.

- [ ] **Step 1: Write the failing tests:**
  - `redactUrl.utils.test.ts`: `hides credentials in a multi-host mongo url` → `mongodb://u:pw@h1:27017,h2:27017/db?replicaSet=rs` → `mongodb://***@h1:27017,h2:27017/db?replicaSet=rs`; `hides a password that itself contains @` → `redis://:p@ss@host:6379` → `redis://***@host:6379`. Existing three tests stay green (`'<invalid url>'` now means "no `scheme://`").
  - `errors.utils.test.ts`: `keeps the driver error name and code so startup failures are diagnosable` → `new Error('Could not connect to mongo at x', { cause: Object.assign(new Error('secret host'), { name: 'MongoServerSelectionError', code: 'ECONNREFUSED' }) })` → `'Could not connect to mongo at x [MongoServerSelectionError: ECONNREFUSED]'`, and the result does not contain `secret host`.
  - `startServer.test.ts` (fake clients: mongo `{ db, close }`, redis `{ ping, close }`, each recording `closed = true`):
    - `names redis and closes mongo when redis is down` → mongo connects, redis rejects → message `Could not connect to redis at redis://cache:6379`, mongo fake `closed`.
    - `closes both clients when the port is taken` → bind a `node:http` server on port 0, pass its port in `env.port` → `startServer` rejects with `EADDRINUSE` in the code, both fakes `closed`; close the blocker in `finally`.
    - `keeps the connect failure as the cause` → mongo rejects → `(error as Error).cause` is the original error.
  - `errorHandler.test.ts`: `hands off to Express when headers are already sent` → call `errorHandler(err, req, fakeRes, next)` with `fakeRes = { headersSent: true }` and a recording `next` → `next` got `err`, no status written.
- [ ] **Step 2:** `pnpm test` → the new tests FAIL.
- [ ] **Step 3: Implement.**
  - `redactUrl`: regex on the authority, not `URL` (multi-host isn't a valid WHATWG URL): userinfo = everything up to the **last** `@` before the first `/` after `scheme://`.
  - `startServer`: `listen` removes its `error` listener once listening; a listen failure closes mongo + redis, then rethrows.
  - `errorHandler`: rename `_next` → `next`; first line `if (res.headersSent) { next(error); return; }`.
  - `index.ts`: startup catch prints `describeError(error)`; `shutdown` wrapped in try/catch → print `describeError`, `process.exit(1)`.
  - `.claude/settings.json` hook: run eslint only for paths under the project: `case "$f" in "$CLAUDE_PROJECT_DIR"/*.ts|"$CLAUDE_PROJECT_DIR"/*.tsx) … ;; esac`.
- [ ] **Step 4:** `pnpm test` → PASS; `pnpm lint && pnpm typecheck && pnpm knip` clean. Write a `.ts` file in the session scratchpad → hook prints nothing.
- [ ] **Step 5:** Stage the files by name.

### Task 2: Small pure helpers — playlist URL, ISO duration, text

**Files:**
- Create: `server/src/import/parsePlaylistUrl.ts`, `server/src/consts/youtube.consts.ts`, `server/src/utils/isoDuration.utils.ts`, `server/src/utils/text.utils.ts`
- Test: `server/src/import/parsePlaylistUrl.test.ts`, `server/src/utils/isoDuration.utils.test.ts`, `server/src/utils/text.utils.test.ts`

**Interfaces:**
- `YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be']`, `UNSUPPORTED_PLAYLIST_IDS = ['WL', 'LL']`, `MIX_PLAYLIST_PREFIX = 'RD'` (in `youtube.consts.ts`).
- `parsePlaylistUrl(input: string): string | null` — trimmed input, `https`/`http` only, host in `YOUTUBE_HOSTS`, returns the `list` query param; `null` for a missing `list`, `WL`/`LL`, `RD…`, or an unparsable string.
- `parseIsoDuration(value: string): number` — seconds; `PT3M45S` → `225`, `PT1H2M3S` → `3723`, `PT45S` → `45`, `P0D` (live) → `0`, garbage → `0`.
- `collapseWhitespace(text: string): string` — trim + runs of whitespace → one space.
- `normalizeForCompare(text: string): string` — NFKD, strip diacritics, lowercase, curly quotes/dashes → ASCII, drop punctuation except letters/digits/spaces, collapse whitespace. Phase 2's matcher reuses it.

- [ ] **Step 1: Write the failing tests:**
  - `parsePlaylistUrl`: `reads list from a playlist url` (`https://www.youtube.com/playlist?list=PLabc` → `PLabc`); `reads list from a YouTube Music url` (`music.youtube.com`); `reads list from a watch url that is inside a playlist` (`/watch?v=x&list=PLabc`); `reads list from a short youtu.be link`; `trims pasted whitespace`; `rejects a single video with no list`; `rejects Watch Later and Liked, which are always private` (`WL`, `LL`); `rejects auto-generated mixes the API cannot read` (`RDxyz`); `rejects a non-YouTube host carrying a list param` (`https://evil.example/playlist?list=PLabc`); `rejects plain text`.
  - `parseIsoDuration`: the five values above.
  - `normalizeForCompare`: `“Don’t Stop Me Now” – Queen` → `dont stop me now queen`; `Beyoncé` → `beyonce`; `  A   B ` → `a b`.
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Implement (use `URL.canParse` + `URL` here; these are single-host URLs).
- [ ] **Step 4:** `pnpm test` → PASS; lint/typecheck clean.
- [ ] **Step 5:** Stage.

### Task 3: Title parser + ~60-title fixture

**Files:**
- Create: `shared/src/consts/parseRule.consts.ts`, `shared/src/types/parseRule.types.ts` (re-export both from `shared/src/index.ts`)
- Create: `server/src/consts/titleNoise.consts.ts`, `server/src/types/youtube.types.ts`, `server/src/types/parsedTitle.types.ts`
- Create: `server/src/import/parseVideoTitle.ts`, `server/src/import/parseTopicChannel.ts`, `server/src/import/parseProvidedToYoutube.ts`, `server/src/import/stripTitleNoise.ts`, `server/src/import/splitArtistTitle.ts`, `server/src/import/channelArtistHint.ts`
- Create: `server/src/import/parseVideoTitle.fixture.json`
- Test: `server/src/import/parseVideoTitle.test.ts`, `server/src/import/stripTitleNoise.test.ts`, `server/src/import/splitArtistTitle.test.ts`

**Interfaces:**
- `PARSE_RULE = { topic: 'topic', providedTo: 'providedTo', separator: 'separator', quoted: 'quoted', channelHint: 'channelHint' } as const`, `type ParseRule` (shared — it is in the API response).
- `interface YoutubeVideo { videoId: string; title: string; channelTitle: string; description: string; durationSec: number }` (`server/src/types/youtube.types.ts`; Task 4 produces these).
- `interface ParsedTitle { artist: string; title: string; releaseYear: number | null; rule: ParseRule }`
- `parseVideoTitle(video: Pick<YoutubeVideo, 'title' | 'channelTitle' | 'description'>): ParsedTitle` — rules in spec order, first that applies wins:
  1. `parseTopicChannel` — channel ends with ` - Topic` → artist = channel minus suffix, title = cleaned video title.
  2. `parseProvidedToYoutube` — description contains `Provided to YouTube by` → the first non-blank line after it (spec's "line 3": `Title · Artist · Artist`) split on ` · `: first part title, second part artist (first listed artist only).
  3. `stripTitleNoise` then `splitArtistTitle` → `separator` or `quoted`.
  4. Fallback `channelHint`: artist = `channelArtistHint(channel)`, title = cleaned title.
  - `releaseYear` from `Released on: YYYY-MM-DD` anywhere in the description, for **every** rule; else `null`.
  - Every returned `title` goes through `stripTitleNoise`; if that leaves it empty, use `collapseWhitespace(rawTitle)`.
- `stripTitleNoise(title: string): string` — removes `TITLE_NOISE_PATTERNS` (case-insensitive regexes in `titleNoise.consts.ts`): bracketed/parenthesised `official (music )?video|audio|lyric video|visualizer`, `lyrics?`, `hd|hq|4k`, `remaster(ed)?( \d{4})?` and `\d{4} remaster(ed)?`, `live( at| from| in) …`, `explicit|clean`, `m/v`; trailing `- Remastered …` / `- \d{4} Remaster` suffixes; `| …` trailing segments; `#hashtags`; `feat.`/`ft.`/`featuring` clauses (bracketed or trailing). Then `collapseWhitespace`.
- `splitArtistTitle(cleaned: string, channelHint: string): { artist: string; title: string; rule: ParseRule } | null` — separators `TITLE_SEPARATORS = [' - ', ' – ', ' — ', ' ｜ ']`, split on the **first** one; if the right side equals `channelHint` under `normalizeForCompare` and the left doesn't, swap (`Title - Artist` uploads). No separator but a quoted segment (`"…"` or `“…”`) → title = quoted text, artist = rest without quotes (or `channelHint` if empty), rule `quoted`. Else `null`.
- `channelArtistHint(channel: string): string` — drop ` - Topic`, `VEVO` suffix, `Official`, `Music` suffix words; split camelCase when the channel has no spaces (`TaylorSwiftVEVO` → `Taylor Swift`).

**Fixture** `parseVideoTitle.fixture.json`: array of `{ "case": string, "video": { "title", "channelTitle", "description" }, "expected": { "artist", "title", "releaseYear", "rule" } }`. ~60 real entries, at least: 8 Topic, 8 Provided-to (incl. multi-artist line and a `- Remastered 2009` title), 8 VEVO/official channels with ` - `, 8 noise variants (`(Official Video)`, `[Official Music Video]`, `(Official Audio)`, `[HD]`, `4K`, `(Visualizer)`, `| Official Video`, hashtags), 6 third-party lyric videos, 4 live, 4 remaster, 6 feat./ft., 3 quoted titles, 3 `Title - Artist` reversed, 3 unicode separators/quotes, 3 noise-only or no-separator junk. Descriptions trimmed to the lines that matter. `case` names the pattern (`"topic channel with remaster suffix"`).

- [ ] **Step 1: Write the failing tests:**
  - `parseVideoTitle.test.ts`: `it.each(fixture)('$case', …)` → `toEqual(expected)`. Plus: `takes the year from Released on: even for a Topic video`; `never returns an empty title for a noise-only title` (`'Official Video'` on channel `'Some Channel'` → title `'Official Video'`, rule `channelHint`).
  - `stripTitleNoise.test.ts`: one test per pattern family above, e.g. `strips "(2011 Remaster)" but keeps "(Don't Fear) The Reaper"` — words in brackets that aren't noise stay.
  - `splitArtistTitle.test.ts`: `splits on the first dash only` (`AC/DC - Back In Black - Live` after noise strip keeps title intact); `swaps when the right side is the channel artist`; `splits on en dash, em dash and fullwidth bar`; `reads a curly-quoted title`; `returns null with no separator or quotes`.
- [ ] **Step 2:** `pnpm test` → FAIL. If importing JSON fails typecheck, add `"resolveJsonModule": true` to `tsconfig.base.json`.
- [ ] **Step 3:** Implement. Keep each file under 150 lines; the patterns list is a flat collection.
- [ ] **Step 4:** `pnpm test` → every fixture case PASS. A failing case means the parser is wrong, not the fixture — only edit an `expected` if the label itself was a mistake, and say which in the gate.
- [ ] **Step 5:** Stage.

### Task 4: `fetchJson` + YouTube client

**Files:**
- Create: `server/src/config/sources.config.ts` (`SOURCES = { timeoutMs: 5000, retries: 1, retryDelayMs: 300 }`), `server/src/sources/http/fetchJson.ts`, `server/src/types/http.types.ts`
- Create: `server/src/sources/youtube/createYoutubeClient.ts`, `server/src/sources/youtube/youtube.schemas.ts`, `server/src/sources/youtube/YoutubeError.ts`, `server/src/config/youtube.config.ts` (`YOUTUBE = { baseUrl: 'https://www.googleapis.com/youtube/v3', maxResults: 50 }`), add `YOUTUBE_ERROR_KIND = { playlistNotFound, upstream }` to `youtube.consts.ts`
- Modify: `server/src/utils/async.utils.ts` (add `sleep(ms: number): Promise<void>`), `server/src/types/youtube.types.ts` (`PlaylistVideos`, `YoutubeClient`, `YoutubeErrorKind`)
- Test: `server/src/sources/http/fetchJson.test.ts`, `server/src/sources/youtube/createYoutubeClient.test.ts`, `server/src/sources/youtube/youtube.fixtures.ts`

**Interfaces:**
- `interface HttpDeps { fetch: typeof fetch; sleep: (ms: number) => Promise<void> }`
- `interface JsonResponse { status: number; body: unknown }`
- `fetchJson(url: string, deps: HttpDeps, label: string): Promise<JsonResponse>` — `signal: AbortSignal.timeout(SOURCES.timeoutMs)`; retries `SOURCES.retries` times after `sleep(SOURCES.retryDelayMs)` on status ≥ 500 or a thrown fetch/timeout error; returns 4xx as-is (caller reads the reason). Final failure throws `Error(\`${label} failed\`)` with the original as `cause` — **never the URL** (it has the key).
- `interface PlaylistVideos { videos: Array<YoutubeVideo & { position: number }>; unavailableIds: string[] }` (`position` 1-based, playlist order)
- `interface YoutubeClient { getPlaylistVideos(playlistId: string): Promise<PlaylistVideos> }`
- `createYoutubeClient(config: { apiKey: string; http: HttpDeps }): YoutubeClient` —
  1. `GET /playlistItems?part=contentDetails&maxResults=50&playlistId=…&key=…` → ordered video ids (first occurrence wins on duplicates).
  2. `GET /videos?part=snippet,contentDetails&id=<comma ids>&key=…` → `snippet.title`, `snippet.channelTitle`, `snippet.description`, `parseIsoDuration(contentDetails.duration)`.
  3. Ids missing from step 2 → `unavailableIds` (private/deleted).
  - Response bodies checked with Zod (`youtube.schemas.ts`, non-strict — YouTube adds fields).
  - `YoutubeError extends Error { readonly kind: YoutubeErrorKind }`: 404 on step 1 → `playlistNotFound`; any other non-2xx, a bad body, or a `fetchJson` failure → `upstream`.

- [ ] **Step 1: Write the failing tests** (`youtube.fixtures.ts` builds small realistic bodies; fake `fetch` records requested URLs and returns queued `Response`s; `sleep` resolves immediately and counts calls):
  - `fetchJson`: `retries once on a 503 then returns the 200`; `retries once on a network error`; `does not retry a 404` (one fetch, status 404 returned); `gives up after one retry`; `does not put the url in the error` (url contains `key=SECRET` → message has no `SECRET`).
  - `createYoutubeClient`: `returns videos in playlist order with durations`; `asks for the first 50 only and ignores nextPageToken` (one `playlistItems` request, URL has `maxResults=50`); `lists private and deleted videos as unavailable`; `keeps the first of a duplicated video`; `maps a 404 playlist to playlistNotFound`; `maps a 403 quota error to upstream`; `maps a malformed body to upstream`; `skips the videos call for an empty playlist`; `never leaks the api key in an error message`.
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `pnpm test` → PASS; lint/typecheck/knip clean.
- [ ] **Step 5:** Stage.

### Task 5: `POST /api/playlists/import`

**Files:**
- Create: `shared/src/schemas/playlist.schemas.ts`, `shared/src/types/playlist.types.ts`, `shared/src/consts/source.consts.ts` (`PLAYLIST_SOURCE = { youtube: 'youtube' }`); re-export from `shared/src/index.ts`
- Modify: `shared/src/consts/apiError.consts.ts` (add `playlistNotFound: 'PLAYLIST_NOT_FOUND'`, `upstream: 'UPSTREAM_ERROR'`)
- Create: `server/src/app/AppError.ts`, `server/src/app/validateBody.ts`, `server/src/import/importPlaylist.ts`, `server/src/routes/playlists.routes.ts`
- Modify: `server/src/consts/apiError.consts.ts` (messages: `invalidPlaylistUrl: 'Paste a public YouTube or YouTube Music playlist link'`, `playlistNotFound: 'Playlist not found or not public'`, `upstream: 'YouTube is not answering right now, try again'`), `server/src/consts/http.consts.ts` (`badGateway: 502`), `server/src/app/errorHandler.ts`, `server/src/app/createApp.ts`, `server/src/types/app.types.ts`, `server/src/types/server.types.ts`, `server/src/app/startServer.ts`, `server/src/index.ts`, `server/src/schemas/env.schemas.ts` + `env.types.ts` (`YOUTUBE_API_KEY` → `youtubeApiKey`, required, non-empty), `.github/workflows/ci.yml` (integration env `YOUTUBE_API_KEY: ci-placeholder`)
- Test: `server/src/routes/playlists.routes.test.ts`, `server/src/import/importPlaylist.test.ts`, `server/src/config/loadEnv.test.ts`, `shared/src/schemas/playlist.schemas.test.ts`, existing `startServer.test.ts` / `health.routes.test.ts` / `errorHandler.test.ts` fixtures updated for the new deps

**Interfaces:**
- Shared: `importPlaylistRequestSchema = z.object({ url: z.string().trim().min(1).max(500) }).strict()`; `importPlaylistResponseSchema` (strict) for `ImportPlaylistResponse { source: PlaylistSource; sourceId: string; videos: ImportedVideo[]; unavailable: string[] }`, `ImportedVideo { position; videoId; rawTitle; channelTitle; durationSec; artist; title; releaseYear: number | null; rule: ParseRule }`.
- `class AppError extends Error { readonly code: ApiErrorCode; readonly status: number }`; `errorHandler` sends `{ error: { code, message } }` with `status` for an `AppError` (after the `headersSent` guard, before the JSON-parse branch).
- `validateBody(schema: ZodType): RequestHandler` — on failure 400 `VALIDATION`, `details` = issue paths + messages (no received values); on success replaces `req.body` with the parsed value.
- `importPlaylist(url: string, deps: { youtube: YoutubeClient }): Promise<ImportPlaylistResponse>` — `parsePlaylistUrl` → `null` throws `AppError(VALIDATION, 400, invalidPlaylistUrl)` **before** any client call; `YoutubeError` → `AppError` (`playlistNotFound` → 404, `upstream` → 502); maps each video through `parseVideoTitle`.
- `createPlaylistsRouter(deps: { youtube: YoutubeClient }): Router` — `POST /api/playlists/import`.
- `AppDeps` gains `youtube: YoutubeClient`; `StartDeps` gains `fetch: typeof fetch`; `startServer` builds `createYoutubeClient({ apiKey: env.youtubeApiKey, http: { fetch: deps.fetch, sleep } })`; `index.ts` passes `globalThis.fetch`.

- [ ] **Step 1: Write the failing tests** (route tests: supertest on `createApp` with a `FakeYoutubeClient` class in the test file that returns canned `PlaylistVideos` or throws a `YoutubeError`, and counts calls):
  - `loadEnv`: `requires YOUTUBE_API_KEY`; `never echoes the youtube key in an error` (bad other field + key `SECRET` → message has no `SECRET`).
  - `playlist.schemas`: `rejects extra keys in the import request`; `response schema rejects a video with no artist`.
  - `importPlaylist`: `parses each video and keeps playlist positions`; `does not call YouTube for an unsupported link` (fake call count 0).
  - routes:
    - `imports a playlist and returns parsed artist and title` → 200, body passes `importPlaylistResponseSchema`, `videos[0]` has the parsed artist/title.
    - `400 VALIDATION for a missing url` and `for a watch url with no playlist`; `for a Watch Later link` → message equals `invalidPlaylistUrl`.
    - `404 PLAYLIST_NOT_FOUND for a private playlist`.
    - `502 UPSTREAM_ERROR when YouTube fails, without the api key` → body text has no `SECRET`.
    - `returns 200 with no videos when every video is unavailable`.
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Implement. Michael adds `YOUTUBE_API_KEY=` to `.env.example` and his real key to `.env`.
- [ ] **Step 4:** `pnpm test` → PASS. `docker compose up -d`, then `MONGO_URL=mongodb://localhost:27017/beatswipe REDIS_URL=redis://localhost:6379 YOUTUBE_API_KEY=x pnpm test:int` → PASS.
- [ ] **Step 5: Manual proof (Michael's key, via `.env`).** `pnpm --filter server dev`, then `curl -s -X POST localhost:4000/api/playlists/import -H 'content-type: application/json' -d '{"url":"<a public playlist>"}' | jq '.videos[] | {position, artist, title, rule}'` → parsed rows. Also try a `WL` link (400) and a made-up `list=` id (404).
- [ ] **Step 6:** Stage.

### Task 6: Import eval — recorded playlists, labels, runner, CI

**Files:**
- Create: `server/evals/import/recordPlaylist.ts`, `server/evals/import/replayFetch.ts`, `server/evals/import/scoreParse.ts`, `server/evals/import/runImportEval.ts`, `server/evals/import/importEval.types.ts`
- Create: `server/evals/datasets/import/recordings/<playlistId>.json` (one per playlist), `server/evals/datasets/import/labels.json`, `server/evals/baselines/import.json`
- Test: `server/evals/import/scoreParse.test.ts`, `server/evals/import/replayFetch.test.ts`
- Modify: `server/package.json` (`eval:record`: `tsx --env-file-if-exists=../.env evals/import/recordPlaylist.ts`; `eval:import`: `tsx evals/import/runImportEval.ts`), root `package.json` (`eval:free`: `pnpm --filter server eval:import`), `vitest.config.ts` (unit include also `**/evals/**/*.test.ts`), `server/tsconfig.json` (include `evals`), `knip.json` (server entries `evals/import/{recordPlaylist,runImportEval}.ts`), `.github/workflows/ci.yml`, `.claude/skills/run-evals/SKILL.md`

**Interfaces:**
- Recording file: `{ playlistId: string; recordedAt: string; playlistItems: unknown; videos: unknown }` — the two raw response bodies, **no URLs, no key**.
- `replayFetch(recording: Recording): typeof fetch` — answers by URL path (`/playlistItems`, `/videos`) with the stored body; anything else → 404. The eval runs the real `createYoutubeClient` on it, so mapping + parsing are both measured.
- `labels.json`: `Array<{ videoId: string; artist: string; title: string; releaseYear: number | null; isSong: boolean; note?: string }>` — hand truth. `isSong: false` (vlogs, intros) is excluded from accuracy and counted separately.
- Types `Recording`, `Label`, `ImportScore` live in `importEval.types.ts`.
- `scoreParse(results: ImportedVideo[], labels: Label[]): ImportScore` where `ImportScore { songs: number; artistAccuracy: number; titleAccuracy: number; bothCorrect: number; yearCoverage: number; byRule: Record<ParseRule, { count: number; bothCorrect: number }>; misses: Array<{ videoId; got; expected }> }`; compares with `normalizeForCompare`; accuracies are 0–1 rounded to 3 places.
- `runImportEval.ts`: replays every recording, scores, prints a short table + misses; `--save` writes `server/evals/results/<YYYY-MM-DD>-import.json`; exits 1 if `bothCorrect` < `baselines/import.json` `bothCorrect`. Spec §10's match accuracy / false-match rate need Deezer and arrive in phase 2 with `expected.deezerId` in the labels.

- [ ] **Step 1: Write the failing tests:** `scoreParse`: `counts a case-and-punctuation difference as correct` (`AC/DC` vs `ac dc`); `excludes non-songs from accuracy`; `reports a miss with what we got and what was expected`; `groups accuracy by rule`. `replayFetch`: `serves the recorded body for each endpoint`; `404s an unknown path`.
- [ ] **Step 2:** `pnpm test` → FAIL; implement; `pnpm test` → PASS.
- [ ] **Step 3: Record (Michael runs it, needs the key).** Pick 5–10 public playlists, ~100 videos total, mixed: YouTube Music (Topic), classic rock VEVO, lyric-channel uploads, live sets. They end up in a **public repo** — Michael chooses whether to use his own playlists or other public ones. `pnpm --filter server eval:record -- <url>` per playlist.
- [ ] **Step 4: Label.** Claude writes `labels.json` from the raw recorded title/channel/description **without running the parser first** (no copying its output). Michael reviews every row.
- [ ] **Step 5:** `pnpm eval:free -- --save` → first results; copy `bothCorrect` into `baselines/import.json`. Fix parser misses that are general (not one-off) with a new fixture case first (Task 3 style), rerun, then set the baseline. Report the number in the gate.
- [ ] **Step 6: CI.** Add job `eval-free` (`needs: quality`, same setup steps, `pnpm eval:free`). Update `run-evals` skill: the import suite exists, `pnpm eval:free [-- --save]`, baseline file path. After merge Michael adds `eval-free` to the `main` ruleset's required checks.
- [ ] **Step 7:** Stage.

### Task 7: Docs, gate, PR

**Files:**
- Modify: `README.md` (status → phase 1; import endpoint with a curl example; `YOUTUBE_API_KEY` in setup; `eval:free` in the scripts table; parse eval numbers), `CLAUDE.md` (commands: `eval:free`, `eval:record`; structure: `sources/youtube`, `import/`, `server/evals/`)

- [ ] **Step 1:** Update the docs (short, casual).
- [ ] **Step 2:** Full check: `pnpm install --frozen-lockfile && pnpm format:check && pnpm lint && pnpm knip && pnpm typecheck && pnpm test && pnpm test:int && pnpm eval:free` → all green.
- [ ] **Step 3:** Run the `phase-gate` skill: files, decisions (with spec sections), proof = the Task 5 curl output + eval table, 3 check questions. **Stop. Wait for "gate passed".**
- [ ] **Step 4 (after approval):** commits on `feat/phase-1-youtube-import`, staged by name, each ending with the `Co-Authored-By` line:
  - `fix(server): phase 0 review follow-ups`
  - `feat(server): playlist url, duration and text helpers`
  - `feat(server): deterministic youtube title parser`
  - `feat(server): youtube client with timeout and retry`
  - `feat(server): POST /api/playlists/import`
  - `feat(evals): recorded import eval and eval-free ci job`
  - `docs: phase 1 readme and claude.md`
- [ ] **Step 5:** `pr-ready` skill → show title/body → on OK, `git push -u origin feat/phase-1-youtube-import` and `gh pr create --base main`. Never merge.
