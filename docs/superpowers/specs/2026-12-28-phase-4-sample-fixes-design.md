# Phase 4 sample fixes: true in real life, clearer reveals

Status: draft, 2026-12-28. Comes from Michael reading the first `pnpm cards:sample` run (5 quizzes on the recorded
fixture). Adds to `2026-12-27-phase-4-play-test-fixes-design.md`. Runs before parent Tasks 15 (finish) and 16.

## A. Wrong or misleading cards (found in the sample)

1. **Reissue years.** "Wherever You Will Go is at least 23 years older than My Immortal" → True, because the
   track matched "My Immortal (Band Version)" with year 2026. Rule: a track whose title or album carries a
   reissue tag (`version`, `remaster`, `re-record`, `anniversary`, `deluxe`, `live`, plus named re-recordings like
   "Synthesis" that come in as a bracketed suffix) has no trusted year unless it came from MusicBrainz's first
   release. With no trusted year, `year` = null for cards (age, generation, decade, order, gap and year-anchor
   cards skip it). Tag list lives in config.
2. **"Based on" options.** "Which song is Bitter Sweet Symphony based on?" offered "Bitter Sweet Symphony (Radio
   Edit)", which is the song itself. Raw titles also leaked in ("Crazy In Love (feat. JAŸ-Z)"). Rule: never offer the
   card's own song (or another version of it) as an option, and show options as short quoted titles like every other
   card.
3. **Title track of a single.** "Bitter Sweet Symphony gave its name to its album" → True, but that album is the
   single (the real album is Urban Hymns). The card only fires when song title = album name, and we have no album
   type (single vs album), so almost every hit is a single. Rule: drop the `titleTrack` template. Cost: one
   template fewer.
4. **Deep cut on a re-recording.** "Bring Me to Life" came out as the deep cut because it matched the 2017
   "Synthesis" re-recording with a low Deezer rank. Rule: tracks with a reissue tag (rule 1 list) stay out of
   popularity cards (deep cut, bigger hit).
5. **Same template twice.** Quiz 4 had two DJ-mix cards (`djMix` and `dancefloorStops`). Rule: at most one card per
   template family per quiz. (The generation card in 4 of 5 sample quizzes isn't a bug: the sample uses an empty
   history. Real play has the 7-quiz fingerprint history.)
6. **Link repeats an earlier answer.** Card 5's answer was "Rain Over Me + Feel This Moment" (shared writer), and
   card 6's did-you-know said "Feel This Moment and Rain Over Me are both by Pitbull". Rule: a playlist-link
   did-you-know can't name the same pair (or set) of songs as another card's answer in the same quiz.

## B. Clearer reveals (Michael)

7. **Show the maths.** The sound did-you-know shows its sum: `"Angel" runs 3:55 (235 s). Sound moves 343 m/s, so
   343 × 235 ≈ 80.6 km.` Same for the walk maths (minutes × walking pace). Speed and pace stay in config
   (`soundMetresPerSec: 343` already exists; 343 m/s is the standard figure at 20 °C).
8. **Why A 440 matters.** Tuning-note explanation: `"Angel" is in C major. Orchestras tune to A (440 Hz) so every
   instrument plays in tune together.` Wording table only.
9. **Musician key spelling.** Keys show the way musicians write them, never "A# minor". Display map per mode:
   major C, Db, D, Eb, E, F, F#, G, Ab, A, Bb, B; minor C, C#, D, Eb, E, F, F#, G, G#, A, Bb, B. Internals keep the
   sharp pitch classes (Camelot and maths unchanged); only rendered text and options change. Source: circle of
   fifths.
10. **Say who the shared writer is.** "Pick the songs with a writer in common" → explanation names every shared
    writer, and leads with the singer if they're one of them: `Taylor Swift wrote both, with Max Martin and
    Shellback.` Otherwise `Max Martin is credited on both.`
11. **Anchor cards about a person name the artist.** "Taylor Swift was born in 1989. Is "Love Again" younger
    than Taylor Swift?" reads like a Taylor or Dua Lipa song (it's by Mira). Rule: when an anchor has an `artist`
    field, its card names songs as `"Love Again" by Mira`. Every other card keeps the short-title rule.
12. **Sample prints the explanation.** `cards:sample` printed only the answer, so the DJ-mix explanation ("same BPM,
    neighbouring keys") and the writer explanation never showed. The printer adds an `Explanation:` line. DJ-mix
    explanation also says the rule plainly: `Smooth blend: tempos within N% and keys next to each other on the
    Camelot wheel.`, with N from config (`djMixSmoothPct`, 3).

## Guard

Rules 1–6 and 9 get checks in `quizGuard.test.ts` over the 50 seeds. The guard fixture gets a reissue track
("(Band Version)" with a late year), a single-named album, and a song whose `basedOn` names another version
of itself. Rules 7, 8, 10, 11 and 12 are wording, covered by unit tests on their render.

## Fixture

Rule 1 runs in `toQuizTrack` (needs the MusicBrainz date), and the fixture stores finished quiz tracks, so the
fixture must be re-recorded after the fix (Michael, ~15 min) before the final sample read.

## Out of scope

- Fixing MusicBrainz 503s. 30/105 tracks had no MusicBrainz data in the first recording; the re-record may do
  better at a quiet hour.
- Wikipedia credit (CC BY-SA) for the fixture's copied sentences: Task 16 README.

## Addendum: second sample read (Michael approved 2026-12-28)

The re-recorded sample showed rules 2–12 working, but years still lie when MusicBrainz is missing: Deezer's date
is the matched album's ("Angel" on a 2019 reissue → "not old enough to drink" → wrong; "Cocaine" 1994 from a
compilation; "Lean On" 2019 from a soundtrack). And a re-recording keeps MusicBrainz's date for that recording
("Bring Me to Life (Synthesis)" 2017).

13. **Card years need MusicBrainz.** A track's card year is its trusted year only when MusicBrainz gave a first
    release date. Deezer/YouTube alone → `year` null for cards. Re-recordings (`re-record`, `re-recorded`,
    `synthesis`, `taylor's version`) → null even with MusicBrainz. Replaces rule 1's "reissue tag" condition.
    Cost: tracks without MusicBrainz (~27% of the sample) give no year cards.
14. **Singular year.** "about 1 year old", never "1 years".
15. **Artist names only on birth-year anchors.** Rule 11 narrows: `withArtistLabels` applies only to an anchor
    with `artist` and `kind: year` (today `taylorSwiftBorn`). Stairway, Bohemian and Beatles keep short titles;
    their `artist` field stays the own-artist guard only.
16. **Fixture stores records.** `eval:record-enriched` saves the `TrackRecord`s (lyrics enrichment removed
    entirely: no chorus, no raw lyrics) plus each playlist's numbered order; `cards:sample` runs `toQuizTrack` at
    print time. Later `toQuizTrack` fixes then need no re-record. One last re-record after this change.
