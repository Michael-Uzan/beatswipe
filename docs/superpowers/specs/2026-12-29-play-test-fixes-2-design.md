# Play-test fixes 2: visual distances, more multi cards, clearer reveals

Status: approved 2026-12-29. Comes from Michael playing two quizzes in chat: Falling In Reverse (4/10) and a ballads
playlist (5/10). One branch, one PR. Phase 5 stays on hold.

## Why

The cards are fun, but some facts are hard to picture ("94 km"), a few reveals confuse, and both quizzes had
6 swipe / 3 single / 1 multi instead of 5 / 3 / 2.

## 1. Places: make the km visual

The fun-maths did-you-knows compare their distance to a real place. Three ways to travel (sound, driving, walking) and
three amounts of music (the card's songs, 5 songs, the whole playlist) keep them varied.

> While "Linger" plays (274 seconds), sound travels about 94 km, almost a third of the way from London to Paris.
>
> Back to back, these 2 songs run 9 minutes. At walking pace that's about 0.8 km, roughly 2 laps of a running track.
>
> Play this whole playlist in the car (46 songs, about 3 hours) and at 100 km/h you'd cover about 300 km, roughly the
> drive from Paris to Brussels.

(Examples show the style. Real numbers come from the data.)

| Music          | Roughly  | Sound (343 m/s) | Driving (100 km/h) | Walking (5 km/h) |
| -------------- | -------- | --------------- | ------------------ | ---------------- |
| 1 song         | 4 min    | 80 km           | 7 km               | 0.3 km           |
| 5 songs        | 20 min   | 410 km          | 33 km              | 1.7 km           |
| Whole playlist | 3 hours  | 3,700 km        | 300 km             | 15 km            |

- 5 songs and whole-playlist facts name the count and total time. The total covers every matched song in the playlist,
  not only the 15 used for the quiz.
- They don't have to be about the card's own songs, so at most 1 whole-playlist and 1 five-song fact per quiz.

**The list** (JSON, a source link on every row):

| Group     | What                                                                                  | Used for |
| --------- | ------------------------------------------------------------------------------------- | -------- |
| Cities    | Capitals of Europe and South America, US state capitals, plus big cities in South America and Israel | sound, driving |
| Canyons   | 10 famous national parks, canyons and nature spots, by length                         | sound or walking, by size |
| Streets   | 20 famous streets                                                                     | walking  |
| Bridges   | 10 famous bridges                                                                     | walking  |
| Buildings | 10 of the tallest or most famous, Eiffel Tower included, by height                    | walking  |
| Sports    | Olympic pool, running track, basketball, soccer, baseball and similar, by length      | walking  |
| More      | Other things people can picture, such as famous ships and planes                      | walking  |

- **Goal: 400+ different comparisons**, counted by a test: place, city pair and part or multiple.
- Sound uses straight-line distance, calculated from coordinates. Driving uses road distance, fetched once from an
  OpenStreetMap-based route service and credited. No hand-typed numbers.
- Driving is only for city pairs joined by road. Trips over the sea, like London to Paris, are sound only.
- The driving text always says "at 100 km/h", so it's clear this is steady-speed maths and not a real travel time.
- Wikidata supplies coordinates and lengths; sports sizes come from the official rules. A script fetches once and the
  JSON is committed. The app never calls Wikidata while running.
- Wikidata can list several lengths for one place. The script flags those, and Michael reviews one generated page
  (`docs/places.md`, like `docs/anchors.md`). Only approved rows are used.

**Picking a comparison:**

- Whole, half, a third or a quarter of a city trip; 1 to 10 times a smaller thing.
- It must land within 10% of the real distance. "About", "almost" and "just over" follow the real difference.
- Whole trips are preferred; parts of a trip are the backup.
- Random among the good matches, never the same place twice in one quiz.
- No good match: no distance fact. The next did-you-know kind is used.
- Always "274 seconds", never "274 s".

## 2. Multi cards

- New multi versions of questions we already have:
  - Which of these are in a minor (or major) key?
  - Which came out in the 1990s? (any decade)
  - Which are fast enough to run to? (above 150 BPM)
- All end with "Pick all that fit." 2, 3 or 4 of the 4 options are correct. About 1 in 5 of these cards has all 4.
- Anchor multi cards get 2 to 4 correct too. "Which two songs are in the same key?" stays at two.
- Existing safety margins stay: a song too close to the limit is never an option.
- **Mix stays 5 / 3 / 2.** The picker saves room for 2 multi cards first. If a playlist can't fill them, it falls back
  to other formats rather than show fewer than 10 cards.

## 3. Clearer cards and reveals

- **A440 card.** Question: `"Everything"'s home note is A.` Reveal: `The home note of "Everything" is F#, not A.`
  Did-you-know: orchestras tune to A (440 Hz) so every instrument plays in tune together.
- **Remaster clue.** Names what the player can't see: `The version of "With Or Without You" here is a 2007 remaster.
  The song itself is older.` Used only when the title says remaster; other titles with a year get the full title.
- **Longest / shortest song.** The reveal names that song and its length.
- **Parent card stays.** True from 26 years apart, false 14–20. The card still says "at least 23 years", so that number
  and the true cutoff become separate settings. The reveal shows the gap.
- **Same-year fact.** Says the year, unless that would spoil a later card.
- **Minor/major clue.** Its payoff card has 2 major and 2 minor options, so the clue rules out two.

## Approaches

- **Places:** (A, picked) a reviewed list with the closest match picked by code; (B) a few fixed landmarks: less work,
  repetitive after a few games.
- **Multi:** (A, picked) multi versions of existing questions; (B) only allow more correct answers on anchor cards: too
  few cards, swipes would still fill in.

## Tests

- The quiz guard runs on single-artist, wide-year and small playlists: 10 cards, 2 multi wherever the data allows.
- Every place text is checked against its own numbers (within 10%).
- All-4-correct cards grade right, and picking only 3 is wrong.
- Then `pnpm cards:sample`, and Michael plays again.

## Not in this batch

- "My Heart Will Go On" shows 1996 instead of 1997 (MusicBrainz has it wrong).
- The 4 videos that didn't match in the ballads playlist.
- AI cards (phase 5).

## My calls, easy to change

"USA capitals" means state capitals; the 10% limit; 100 km/h for driving; no driving across the sea; 1 in 5 cards with all 4 correct; ships and planes in "More"; extra
cities in South America and Israel, because the capitals alone give almost no usable pairs there.

## Changes after chat play 3 (approved 2026-12-31)

These replace the parts of section 1 they contradict.

Michael liked "walk Oxford Street" and "change / hoping for a ___ of heart". He didn't like "Pick 5 songs…", walking a
building's height, or doing anything 5 to 10 times, because nobody does that.

**Distances are trips people really make.**

- One way, or there and back. Only running laps, bases and pool lengths go up to 4 times. No halves, thirds or quarters.
- The trip and the music last the same time, within 3%. No match, no fact.
- Three activities: walk (5 km/h), run (10 km/h), drive between two cities (100 km/h). Walks and runs use streets, parks,
  bridges people can cross on foot, and sports. Building heights, ships and planes are never walked.
- Music is the card's songs or the whole playlist. The five-song fact is gone. At most 2 distance facts per quiz.
- One song can also be held against sound: the whole straight line between two cities, within 3%.

> Walk Fifth Avenue (USA) from end to end (10 km, at 5 km/h) and it takes almost exactly as long as the 30 songs we know in
> this playlist: 2 hours 1 minute.

**Sound facts turn the question around: how long does the sound take?**

- A scream from the top of a famous tower down to the ground.
- A concert speaker heard at the far end of a famous stadium's pitch.
- Speakers on the Moon or the International Space Station, always with "If space had air".

New numbers (stadiums, Moon, ISS) are reviewed by Michael in `docs/places.md` like every other row.

**Missing-word cards.** A quiz gets a "one word missing from several songs" card whenever a fresh one exists. Wrong words
should be able to fit the gap: no numbers or adverbs like "ever", and the same kind of ending as the answer where possible.

### After chat play 4 (2026-12-31)

- Every sound fact is about a song on the card or the playlist, and ends with a short "Why:" calculation:

  > Play "Only Time" (82 BPM) from the top of the Burj Khalifa (UAE) and dancers on the ground are about 3 beats behind.
  > Why: 828 m ÷ 343 m/s = 2.4 seconds, and 2.4 × 82 ÷ 60 ≈ 3 beats.

- The writers card names the writers.
- A fill-the-blank card never hides a word from the song's own title.
