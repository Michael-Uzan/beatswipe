# Design: "guess the song" card

Status: approved 2026-12-31.

## Context

BeatSwipe is a music quiz, but today you only read about songs. This card lets you hear one: about 2 seconds of a song from
your own playlist, and you type its title. It also adds variety before phase 5, where AI comes last, once it knows
which card types exist.

**Goals:** a real "I know this!" moment; the answer never leaks; work done for a song is saved and reused.

**Not now:** the 30 second preview, YouTube link, Spotify plays, the extra Billboard request, the real frontend
(phase 8), anything AI.

**It failed if:** a clip is silent, the title can be found without listening, or the reveal shows wrong facts.

## How it plays

```
Try 1   ▶ 1.7 sec    ______
Try 2   ▶ same sec   ______
Try 3   ▶ new 2.3 s  z____e      wrong → card failed
```

- A correct answer on any try scores 1 point. The reveal says which try.
- "Hear another part" skips straight to try 3 (clip 2 and the letters) from try 1 or 2, so a player who doesn't know the
  song never guesses just to move on. On try 3 the button is "Give up". It used to cost one try and replay the same clip.
- 3 of the 10 cards when the quiz has 12+ songs, otherwise 1. One in each third of the quiz, never next to each other.
  It was 2 at first; Michael asked for a third after playing.
- The other 7 cards aim for 3 swipe, 2 single, 2 multi (without guess cards: 5 / 3 / 2). If only two or one can be
  made: 4 / 2 / 2 or 5 / 2 / 2.

**Blanks**
- One `_` per letter or digit. Spaces and punctuation are shown.
- Try 3 shows first and last letter. Words of 1-3 letters show only the first.
- The title is the short one, without "(Remastered)", "feat." or " - Radio Edit".

**Checking the answer**
- Ignores case, accents, punctuation, spaces, and "&" vs "and".
- Typos allowed by title length: up to 3 letters 0, 4-7 letters 1, 8+ letters 2. Swapped neighbours count as one.
- Typing another song from the quiz exactly is always wrong, even if it is close.

## Picking the songs

- Drawn with the quiz seed from its (up to 15) songs. Songs guessed in the playlist's last 7 quizzes come last.
- Skipped: titles not in Latin letters, titles under 3 letters, and two quiz songs with the same title.
- If a song has no preview or no usable clip, try the next. Stop after 5 songs and make fewer guess cards. The quiz
  never fails because of this card; normal cards fill the gap.

**Nothing else in the quiz may name these songs.** Checks still run on all songs, because "the oldest song here" must
stay true for the whole playlist. Then we drop any card, clue or did-you-know that touches a guess song. A test looks
for the quoted title in every text of the quiz.

## Clips

**Approaches considered**

| Way | Trade-off |
|---|---|
| **Cut in Node while building the quiz (Michael's pick)** | Nothing to install, problems found before play. Bigger files. |
| ffmpeg while building | About 13 KB per clip instead of 88 KB per second, but must be installed on every machine. |
| Cut on first play | Quiz builds a bit faster, but the player waits and failures show up mid-quiz. |

**Steps, once per song:**
1. Ask Deezer for the track to get a fresh preview link. Never save the link.
2. Download it: Deezer's preview host only, 5 second timeout, size limit.
3. Decode with `mpg123-decoder` (new dependency, MIT; one preview took 68 ms).
4. Measure the loudness of each whole second, skipping the first and last.
5. Keep seconds above -35 dB and within 6 dB of the song's middle loudness. Pick two starts, at least 8 seconds apart,
   where every second the clip touches was kept. Clip 1 (tries 1 and 2) is 1.7 seconds, clip 2 (try 3) is 2.3. Both were
   1 second at first; Michael's test play found that far too hard.
6. Save both as mono WAV with a 10 ms fade at each end, so there is no click.

Silence is rare: 1 of 1,161 seconds in 40 real previews was below -35 dB.

**Saved in a new Mongo collection, `guessSongs`,** one record per song (ISRC): both clips (about 353 KB), picture
address, album, number of covers and a version number. Any later quiz or playlist reuses it with no download. Raising
the version in config makes songs get cut again. No expiry.

**Rule change:** phase 2 said previews are not stored. New rule for `data-privacy.md`: at most two short clips per
song (1.7 and 2.3 seconds), never the preview or its link, and no clips in git.

**Deezer's terms don't allow saving clips,** and we found no exception for local or learning use. Their
[developer guidelines](https://developers.deezer.com/guidelines) say: "Local Storage/Offline Storage of audio data is
strictly forbidden." So this is a local demo only. Any public version needs Deezer's written permission or songs licensed
for it.

## API

| Call | Change |
|---|---|
| `POST /api/quiz/generate` | Stops sending `tracks`. A guess card has format `guess`, neutral text ("Which song is this?"), the blanks, `options: null` and empty `trackNumbers`. |
| `GET /api/quiz/:quizId/cards/:cardId/clips/:n` | New. Returns the WAV, not cached by the browser. Clip 2 is refused until two tries are used or the card is finished. |
| `POST /api/quiz/:quizId/guess` | New. `{ cardId, guess }`, where `guess: null` skips to clip 2, or gives up on it. Returns either "try again" (tries left, blanks, which clip) or "done" with the reveal. |
| `POST /api/quiz/:quizId/answer` | Unchanged. Refuses guess cards with `WRONG_ANSWER_TYPE`. |
| `GET /api/quiz/:quizId/summary` | Sends `tracks` only once every card is answered. |

- Tries are saved on the quiz in one atomic step, so two requests at once can't win an extra try. The final result
  also goes into `answers`, so score and streak work as today.
- No title, artist, ISRC or Deezer id in any address, header, file or error before the card is finished.
- Import and enrich still show the playlist's titles. That is the player's own list, before the quiz starts.

## Reveal

```
[cover]  Zombie, The Cranberries
         1994 · No Need to Argue
         Reached No. 1 in Australia, Belgium, Denmark, France...
         ♪ one chorus line
         💡 one story sentence
```

A new `song` part on the reveal; other cards send `null`. **A missing fact means no line, never a guess.**

- **Year:** only the trusted year we already have.
- **Album and picture:** use Deezer's when the album belongs to the song's artist. Of 45 sample songs, 2 were matched
  to somebody else's compilation or soundtrack; those show the artist photo instead. For those and for singles, the
  album name comes from MusicBrainz (earliest normal album), or is left out.
- **Chorus:** the short quote we already save (25 words at most).
- **Story:** a sentence from the song's Wikipedia article, never the one used as impact.
- **Impact:** the first one available:
  1. A Wikipedia sentence about a chart peak, award, sales or streams, or radio, with its source link. Skip sentences
     that mention a version or cover: the "Lady Marmalade" article also covers the 1974 hit.
  2. "MusicBrainz lists 170 covers of it", from 5 covers up.
  3. YouTube views of the playlist's own video, from 10 million up, worded as that upload's views. Needs the
     `statistics` part on the call we already make, so playlists imported earlier have none until re-imported.

In the sample, 52 of 71 songs with an article mention at least one impact, before the version rule. Cover counts are
known for only one song so far; other lookups hit a busy server.

## Test page

`playground/`, added to `.gitignore`: one HTML page plus a tiny Node script with no dependencies that serves it and
forwards `/api` to `localhost:4000`. It plays a whole quiz, all card formats. Nothing committed depends on it.

## Where it goes in the code

- **Reuse:** `createRng` (`utils/random.utils.ts`), `normalizeForCompare` (`utils/text.utils.ts`), the Deezer client
  and its throttle, the MusicBrainz client, `wikiFacts` (`templates/`), `fingerprintOf` for no-repeats,
  `quizzes.recentHistory`, `withTimeout`.
- **New:** `server/src/guess/` (pick song, blanks, check guess, loudness, cut clip, prepare song, reveal facts),
  `config/guess.config.ts` for every number above, `db/createGuessSongStore.ts` with a fake.
- **Change:** `quiz/generateQuiz.ts` prepares the songs, then `buildQuiz.ts` stays pure and gets them as input;
  `pick/pickCards.ts` and `templates.config.ts` (card counts); `quiz/arrange/` (drop what touches guess songs, place the
  cards); `quiz/summarizeQuiz.ts`; `db/createQuizStore.ts`; `routes/quiz.routes.ts`; `shared/src/schemas/quiz.schemas.ts`.
- **Docs:** README, `CLAUDE.md`, `data-privacy.md`, and the main spec's preview, `/generate` and summary parts.

## Verification

**Offline tests**
- Typos, accents, short titles, another quiz song typed, skip.
- Blanks for "In the End", "Don't Cha", "1979".
- Loudness on made-up audio: silence, one loud second, a fade. A song with no usable second is skipped.
- No title or id of a guess song in `/generate`, "try again", clip headers, errors or an unfinished summary.
- Clip 2 refused early; no 4th try; a second quiz with the same song downloads nothing.
- Small, one-artist and missing-data playlists still build. "Oldest here" stays true with guess songs set aside.

**Integration tests:** the clip store, and parallel guesses against real Mongo.

**By hand:** `pnpm lint`, `typecheck`, `test`, `test:int`, `knip`, then play two quizzes from one real playlist in the
test page. Listen to every clip, check every reveal fact, and confirm in the network tab that no title leaks.

## Calls made by Claude, approved with the doc

Michael decided: typing, three tries, blanks, a different second on try 3, cover art and facts on the reveal, varied
impact, cutting in Node. He okayed the 1 point, 2 cards and typo ideas in chat. These are new here:

1. Skip button (after the first play it jumps straight to clip 2).
2. 1 guess card instead of 3 when the quiz has under 12 songs.
3. The 3 / 2 / 2 mix for the other cards.
4. Artist photo when Deezer matched the wrong album.
5. The song list appears in the summary only after the last card.
6. The same two clips every time a song comes back, since clips are saved.

Size: medium project, one branch and one PR. I read this through as the builder myself; no separate reviewer ran.
