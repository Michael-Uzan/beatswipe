# BeatSwipe

Paste a YouTube playlist, get a 10-card quiz about the songs in it — swipe true/false, single choice, multi
select. Some cards come from plain templates (BPM, key, release year), the rest from Claude digging through
Wikipedia, credits and lyrics in a bounded tool loop, with code checking every fact before it reaches you.

**Status:** phase 1 — YouTube import. Paste a playlist link, get back each video with its artist, title and
release year pulled out of the messy YouTube title. No Deezer matching or quiz yet.

## Run it locally

Needs Node 22, pnpm 10 and Docker.

```
pnpm install
docker compose up -d
cp .env.example .env        # then put your YouTube Data API key in YOUTUBE_API_KEY
pnpm --filter server dev
curl -s localhost:4000/health
# {"status":"ok","services":{"mongo":"up","redis":"up"}}
```

Stop Redis (`docker compose stop redis`) and `/health` answers 503 with `"redis":"down"` within a second.

## Import a playlist

```
curl -s -X POST localhost:4000/api/playlists/import \
  -H 'content-type: application/json' \
  -d '{"url":"https://music.youtube.com/playlist?list=<id>"}'
```

You get `videos` (position, raw title, channel, duration, parsed `artist` / `title` / `releaseYear`, and which
`rule` parsed it) plus `unavailable` for private or deleted videos. Only the first 50 videos are read. Watch
Later, Liked and auto-mixes can't be read by the API, so they get a 400. YouTube Music's curated playlists
(`RDCLAK…`) work.

Title parsing is plain code, no AI: Topic channels first, then the "Provided to YouTube by" block, then the title
itself with the noise (`(Official Video)`, `[HD]`, `ft. …`, remaster tags) stripped.

## Scripts

| Script           | What it does                                 |
| ---------------- | -------------------------------------------- |
| `pnpm lint`      | ESLint, zero warnings                        |
| `pnpm typecheck` | `tsc --noEmit` in every package              |
| `pnpm test`      | unit tests, offline                          |
| `pnpm test:int`  | integration tests against real Mongo + Redis |
| `pnpm knip`      | unused files, exports and deps               |
| `pnpm format`    | Prettier                                     |
| `pnpm eval:free` | import eval on recorded playlists, offline   |

## Layout

`shared/` holds Zod schemas and types both sides use; `server/` is the Express API. The frontend lands in
phase 8.

## Evals

`pnpm eval:free` replays real recorded playlists through the client + parser and checks the parse against
hand labels. CI fails if accuracy drops below the saved baseline.

Five recorded playlists: 2000s rock, 2000s pop, current lyric-channel uploads, and two YouTube Music curated
lists (current pop and phonk / Brazilian funk, which brings the Topic tracks and release years).

| Eval                                          | Songs | Artist + title correct |
| --------------------------------------------- | ----- | ---------------------- |
| Unseen, first run (lyric channel + 2000s pop) | 92    | 85 (92.4%)             |
| Unseen, first run (YouTube Music pop + phonk) | 100   | 81 (81%)               |
| All 5 playlists, now                          | 242   | 227 (93.8%) — baseline |

What's left is mostly stuff the title can't tell you: film lyric videos that never name the performer,
`Title - Artist` uploads on lyric channels, artists only in the description. Deezer matching (phase 2) can try
both orders. The rest are one-off tails like `from the … Mixtape`.

## Design

Full design and build phases: [docs/superpowers/specs/2026-12-16-playlist-quiz-design.md](docs/superpowers/specs/2026-12-16-playlist-quiz-design.md).
