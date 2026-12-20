# BeatSwipe

Paste a YouTube playlist, get a 10-card quiz about the songs in it — swipe true/false, single choice, multi
select. Some cards come from plain templates (BPM, key, release year), the rest from Claude digging through
Wikipedia, credits and lyrics in a bounded tool loop, with code checking every fact before it reaches you.

**Status:** phase 2 — import + Deezer matching. Paste a playlist link, each video gets its artist and title
pulled out of the YouTube title, then matched to a real Deezer track and saved. No quiz yet.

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

You get a `playlistId`, a `summary` and the `videos`:

```
{
  "playlistId": "6b2469eba0fad5958957872d",
  "summary": { "videos": 50, "matched": 49, "unmatched": 1, "duplicates": 0, "lookupFailed": 0 },
  "videos": [{ "position": 1, "videoId": "TIy3n2b7V9k", "artist": "Avril Lavigne", "title": "Sk8er Boi",
    "match": { "status": "matched", "via": "strict", "score": 0.956,
      "track": { "deezerId": 15587466, "isrc": "USAR10200229", "artist": "Avril Lavigne", "title": "Sk8er Boi", "durationSec": 203 } }, … }],
  "unavailable": []
}
```

Each video also keeps its raw title, channel, duration and `releaseYear`. `unavailable` lists private or deleted
videos. Only the first 50 videos are read. Watch Later, Liked and auto-mixes can't be read by the API, so they get
a 400. YouTube Music's curated playlists (`RDCLAK…`) work.

Title parsing is plain code, no AI: Topic channels first, then the "Provided to YouTube by" block, then the title
itself with the noise (`(Official Video)`, `[HD]`, `ft. …`, remaster tags) stripped.

Then each video goes to Deezer search: an exact `artist:"…" track:"…"` query first, a loose one if that misses, and
the loose results again with artist and title swapped (for `Title - Artist` uploads). Candidates are scored on
title, artist and duration, with a penalty for live / remix / karaoke takes you didn't ask for. Below the cutoff
the video stays `unmatched` — a wrong match is worse than none. The same song twice in a playlist is marked
`duplicate`. If Deezer fails for one video it's `lookupFailed` and gets retried on the next import; if it fails
for all of them you get a 502.

Importing the same playlist again is quick (YouTube and Deezer answers are cached) and keeps the same
`playlistId`.

## Fix a match by hand

```
curl -s -X POST localhost:4000/api/playlists/<playlistId>/tracks/manual \
  -H 'content-type: application/json' \
  -d '{"videoId":"IRvGZffXhfk","artist":"ATC","title":"Around the World"}'
```

Searches Deezer with what you typed and saves the match (`via: "manual"`). It still has to clear the score cutoff,
so a typo gets a 422 instead of a wrong song. Manual matches survive a re-import. Unknown playlist or video → 404.

## Where data goes

| Store | What                                                                                 |
| ----- | ------------------------------------------------------------------------------------ |
| Mongo | `tracks` (one per ISRC), `playlists` (videos + matches, unique per YouTube playlist) |
| Redis | `yt:playlist:*` 6h, `deezer:search:*` 30 days (empty results 1 day), keys are hashes |

Redis down just means no cache; the import still works.

## Scripts

| Script           | What it does                                 |
| ---------------- | -------------------------------------------- |
| `pnpm lint`      | ESLint, zero warnings                        |
| `pnpm typecheck` | `tsc --noEmit` in every package              |
| `pnpm test`      | unit tests, offline                          |
| `pnpm test:int`  | integration tests against real Mongo + Redis |
| `pnpm knip`      | unused files, exports and deps               |
| `pnpm format`    | Prettier                                     |
| `pnpm eval:free` | import + match eval on recordings, offline   |

## Layout

`shared/` holds Zod schemas and types both sides use; `server/` is the Express API. The frontend lands in
phase 8.

## Evals

`pnpm eval:free` replays real recorded playlists (and their recorded Deezer searches) through the whole import
and checks the parse and the Deezer match against hand labels. CI fails if anything drops below the saved baseline.

Five recorded playlists: 2000s rock, 2000s pop, current lyric-channel uploads, and two YouTube Music curated
lists (current pop and phonk / Brazilian funk, which brings the Topic tracks and release years).

| Eval                                          | Songs | Artist + title correct |
| --------------------------------------------- | ----- | ---------------------- |
| Unseen, first run (lyric channel + 2000s pop) | 92    | 85 (92.4%)             |
| Unseen, first run (YouTube Music pop + phonk) | 100   | 81 (81%)               |
| All 5 playlists, now                          | 242   | 227 (93.8%) — baseline |

What's left is mostly stuff the title can't tell you: film lyric videos that never name the performer,
artists only in the description, one-off tails like `from the … Mixtape`.

**Deezer match.** Two more playlists (blues, 2010s EDM) were recorded and labelled before any tuning, as an
unseen check. Tuning only looked at the first five. "Correct" means the right Deezer track, or no match when the
song isn't on Deezer; a false match is a wrong track picked.

| Eval                            | Songs on Deezer | Correct     | False matches |
| ------------------------------- | --------------- | ----------- | ------------- |
| Unseen, first run (blues + EDM) | 94              | 81 (86.2%)  | 0             |
| Unseen, after tuning            | 94              | 86 (91.5%)  | 0             |
| First 5 playlists, after tuning | 241             | 227 (94.2%) | 0             |
| All 7, now                      | 334             | 312 (93.4%) | 0 — baseline  |

The one tuning fix: Deezer sometimes leaves `(feat. …)` in its short title, which dragged good matches under the
cutoff. Misses now are mostly junk the parser left in the title, songs Deezer lists under another artist, and
KPop Demon Hunters lyric videos that never name the singer. Parse accuracy over all 7 is 92.9%.

## Design

Full design and build phases: [docs/superpowers/specs/2026-12-16-playlist-quiz-design.md](docs/superpowers/specs/2026-12-16-playlist-quiz-design.md).

## Credits

BPM and key data by [GetSongBPM](https://getsongbpm.com).
