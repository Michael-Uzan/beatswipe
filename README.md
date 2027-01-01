# BeatSwipe

Paste a YouTube playlist, get a 10-card quiz about the songs in it — swipe true/false, single choice, multi
select, and guess the song from about 2 seconds of it. Some cards come from plain templates (BPM, key, release year), the
rest from Claude digging through Wikipedia, credits and lyrics in a bounded tool loop, with code checking every fact
before it reaches you.

**Status:** phase 4 — playable template quiz, no AI yet. Import a playlist, generate a 10-card quiz from templates
plus [reviewed anchor facts](docs/anchors.md) and [real places](docs/places.md), answer each card (graded with an explanation), then get a summary.
Up to three of the cards play a clip and ask for the song title.

## Run it locally

Needs Node 22, pnpm 10 and Docker.

```
pnpm install
docker compose up -d
cp .env.example .env        # then put your YouTube Data API key in YOUTUBE_API_KEY
                            # GETSONGBPM_API_KEY is optional: without it tempo is just skipped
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

Each video also keeps its raw title, channel, duration, view count and `releaseYear`. `unavailable` lists private or
deleted videos. Only the first 50 videos are read. Watch Later, Liked and auto-mixes can't be read by the API, so they get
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

## Enrich the quiz tracks

```
curl -s -X POST localhost:4000/api/playlists/<playlistId>/enrich
```

Picks the 15 tracks the quiz will use and fills in what each source knows. You get one line per track saying how
each source went (`found`, `notFound`, `failed`, `cached`, `skipped`) plus the release year:

```
{ "playlistId": "6b2469eba0fad5958957872d",
  "tracks": [{ "trackNumber": 1, "isrc": "NOG841549010", "artist": "Alan Walker", "title": "Faded",
    "sources": { "musicbrainz": "found", "deezerRelease": "found", "tempo": "notFound", "wikipedia": "found", "lyrics": "found" },
    "releaseYear": { "year": 2015, "trusted": true } }, … ] }
```

| Source      | What we take                                      | Pacing                |
| ----------- | ------------------------------------------------- | --------------------- |
| MusicBrainz | writers, producers, first release, cover / sample | 1.1s, backoff 2/6/15s |
| Deezer      | album release date                                | 110ms (shared quota)  |
| GetSongBPM  | BPM and key (needs the key)                       | 250ms                 |
| Wikipedia   | the song's article, intro text kept with its URL  | 1s, backoff 2/4s      |
| LRCLIB      | lyrics → one chorus quote, 25 words max           | 100ms                 |

Every request says `BeatSwipe/0.1 (+https://github.com/Michael-Uzan/beatswipe)`. MusicBrainz and Wikimedia ask for
a contact URL.

The first run on a fresh playlist takes about 30s. After that it's mostly cache: a found result is kept for good,
a `notFound` gets retried after 7 days, a `failed` one on the next run. MusicBrainz has been answering "server
busy" to everyone a lot lately, so a run where it fails can take a few seconds longer. The release year comes from
Deezer and MusicBrainz; a later year somewhere else counts as a reissue, but an earlier one makes the year untrusted.
MusicBrainz is sometimes off (it dates "Kryptonite" by a 1997 demo), so the release date in the song's Wikipedia
article can correct it.

Full lyrics never go to Mongo. They sit in Redis for an hour, and Mongo only keeps the chorus quote. To check
what got stored for one track:

```
curl -s localhost:4000/api/debug/tracks/NOG841549010
# { "track": { …, "enrichment": { … } }, "rawLyricsCached": false }   (true for an hour after enrich)
```

## Play a quiz

```
curl -s -X POST localhost:4000/api/quiz/generate -H 'content-type: application/json' \
  -d '{"playlistId":"<playlistId>"}'
```

Enriches the playlist, then builds 10 cards (no AI yet). The response has the quiz id and the cards, never the
answers or the song list. `partial` is true when the quiz came out short. Fewer than 10 matched songs gets a
422 with the videos you can fix by hand.

```
{ "quizId": "…", "partial": false,
  "cards": [{ "id": "c1", "format": "swipe", "text": "…", "options": null, "trackNumbers": [1],
    "topics": ["RELEASE_HISTORY"], "origin": "template", "anchorWorld": null, "guess": null }, …] }
```

Answer a card with its `id`:

```
curl -s -X POST localhost:4000/api/quiz/<quizId>/answer -H 'content-type: application/json' \
  -d '{"cardId":"c1","answer":true}'
# { "correct": true, "correctAnswer": true, "explanation": "…",
#   "didYouKnow": { "text": "…", "sourceUrl": "…", "kind": "fact" }, "correctOptionIds": null, "song": null }
```

Swipe cards take `true`/`false`, single cards an option id, multi cards an array of ids. `didYouKnow` can be
`null`; its `kind` is `fact`, `hint` (helps with a later card) or `teaser` ("Coming up: …"). Each card can be answered once (409 after that). Quizzes expire after 7 days.

### Guess the song

A guess card has `format: "guess"`, no options or track numbers, and a clue:
`"guess": { "triesLeft": 3, "blanks": "______", "clip": 1 }`. Fetch that clip (a WAV of 1.7 seconds, or 2.3 for clip 2) and type the title:

```
curl -s localhost:4000/api/quiz/<quizId>/cards/<cardId>/clips/1 -o clip.wav

curl -s -X POST localhost:4000/api/quiz/<quizId>/guess -H 'content-type: application/json' \
  -d '{"cardId":"<cardId>","guess":"zombie"}'
# { "status": "tryAgain", "clue": { "triesLeft": 2, "blanks": "______", "clip": 1 } }
# or, when the card is over: { "status": "done", "reveal": { …, "song": { … } } }
```

You get 3 tries. `"guess": null` skips to clip 2 and the last try, or gives the card up if you are already there.
Try 3 plays a different second (clip 2, locked until then) and shows the first letter of each word, plus the last one
for longer words. Case, accents and punctuation don't matter, and longer titles forgive a typo or two.
Guess cards don't work on `/answer`.

The reveal's `song` has the title, artist, year, album, cover, a chorus line, one "impact" line (chart, award, sales or
radio from Wikipedia, else cover count or YouTube views) and the try you got it on. A fact we don't have is `null`. Playlists
imported before view counts need a re-import to get the views line.

A quiz gets 3 guess cards with 12+ songs, otherwise 1, and fewer if no good clip turns up. No other card names those
songs. The clips are cut from Deezer's 30s preview when the quiz is built and kept in Mongo. Deezer's
[guidelines](https://developers.deezer.com/guidelines) don't allow storing audio, so this is a local demo only: a public
version needs their written permission or songs licensed for it.

### Summary

```
curl -s localhost:4000/api/quiz/<quizId>/summary
# { "quizId": "…", "score": 7, "total": 10, "bestStreak": 4,
#   "cards": [{ "card": { … }, "answer": true, "reveal": { … } }, …] }
```

The summary lists every card with your answer and its reveal; both are `null` for cards you haven't finished.
`tracks` (the quiz's song list) is `null` until every card is answered.

## Distances

Some did-you-knows hold the music against a trip people really make: walk (5 km/h) or run (10 km/h) a street, park,
bridge or some laps, or drive between two cities (100 km/h). One way or there and back (laps up to 4), and only when
the trip and the music last the same within 3%, like "Drive from Jerusalem to Tel Aviv (Israel): 66 km at 100 km/h.
That takes almost exactly as long as...". Others turn it around and ask how long sound takes: a song played off a
tower or across a stadium, or on the Moon or the space station ("if space had air"). Those name a song or the playlist
and show the sum ("Why: 828 m ÷ 343 m/s = 2.4 seconds..."). At most 2 per quiz.

The places are JSON files in `server/src/config/places/`, and only rows marked `approved` reach a card.
`pnpm places:fetch` refills them from Wikidata and OSRM (one request a second) and keeps the approval of rows that
didn't change. The app itself never calls either.

## Where data goes

| Store | What                                                                                                                                                      |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mongo | `tracks` (one per ISRC, plus `enrichment` and `releaseYear`), `playlists` (videos + matches), `guessSongs` (two 1s clips, cover link, album, cover count) |
| Redis | `yt:playlist:*` 6h, `deezer:search:*` 30 days (empty 1 day), `wiki:*` 30 days, `lyrics:raw:*` 1h                                                          |

Redis down just means no cache; the import still works.

## Scripts

| Script                                      | What it does                                                |
| ------------------------------------------- | ----------------------------------------------------------- |
| `pnpm lint`                                 | ESLint, zero warnings                                       |
| `pnpm typecheck`                            | `tsc --noEmit` in every package                             |
| `pnpm test`                                 | unit tests, offline                                         |
| `pnpm test:int`                             | integration tests against real Mongo + Redis                |
| `pnpm knip`                                 | unused files, exports and deps                              |
| `pnpm format`                               | Prettier                                                    |
| `pnpm eval:free`                            | import + match eval on recordings, offline                  |
| `pnpm --filter server eval:enrich`          | enrichment coverage, live network, manual                   |
| `pnpm anchors:review`                       | regenerates [docs/anchors.md](docs/anchors.md)              |
| `pnpm places:review`                        | regenerates [docs/places.md](docs/places.md)                |
| `pnpm places:fetch`                         | refreshes the places data, live network, manual             |
| `pnpm cards:sample`                         | sample quizzes from the recorded fixture, with explanations |
| `pnpm --filter server eval:record-enriched` | records the enriched fixture (keys + live sources)          |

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

**Enrichment coverage.** `eval:enrich` replays the same 7 playlists through import and enriches each one's 15
quiz tracks against the real sources. It's live network, so it's not in CI and there's no baseline, just numbers.
Wiki picks are checked against 32 hand-labelled songs.

| Source      | Found | Not found | Failed |
| ----------- | ----- | --------- | ------ |
| MusicBrainz | 71%   | 11%       | 15%    |
| Deezer      | 95%   | 0%        | 0%     |
| GetSongBPM  | 39%   | 56%       | 0%     |
| Wikipedia   | 71%   | 24%       | 0%     |
| LRCLIB      | 90%   | 5%        | 0%     |

105 tracks. Wiki precision 100% (33/34 labels right, one miss, no wrong article). A chorus quote came out for 96% of
the songs with lyrics. The release year is trusted for 97%. All MusicBrainz failures were its "server busy" 503s.
GetSongBPM just doesn't know most of these songs, so BPM cards will be rarer than planned.

## Design

Full design and build phases: [docs/superpowers/specs/2026-12-16-playlist-quiz-design.md](docs/superpowers/specs/2026-12-16-playlist-quiz-design.md).
The guess card has its own: [2026-12-31-guess-the-song-design.md](docs/superpowers/specs/2026-12-31-guess-the-song-design.md).

## Credits

BPM and key data by [GetSongBPM](https://getsongbpm.com).

City coordinates and most landmark sizes come from [Wikidata](https://www.wikidata.org) (CC0); the rest link their
source in [docs/places.md](docs/places.md). Road lengths are © [OpenStreetMap](https://www.openstreetmap.org/copyright)
contributors, available under the [ODbL](https://opendatacommons.org/licenses/odbl/), and were calculated with
[OSRM](https://project-osrm.org).

The enriched fixture in `server/evals/datasets/cards/` includes text excerpts from Wikipedia, licensed
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The link to each article is kept in the fixture
next to its text. No lyrics are stored in git.
