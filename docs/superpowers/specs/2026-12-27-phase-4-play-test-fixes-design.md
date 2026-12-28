# Phase 4 play-test fixes — sensible anchors, rare links, no echo

Status: approved by Michael 2026-12-27, after playing a Taylor Swift playlist on the did-you-know rework branch.
Adds to `2026-12-27-phase-4-did-you-know-rework-design.md`.

## What went wrong

- "A standard piano has 88 keys. Does "exile" last more than 88 full minutes?" — anchors pair with any song
  measure of the same kind, at any scale.
- "Bone flutes … at least 35,000 years old. Is the gap between X and Y smaller than that?" — same bug.
- "Taylor Swift was born in 1989. 'Call It What You Want' came out before that." — anchor outside the playlist's
  years, and about the songs' own artist.
- Did-you-know "Taylor Swift is behind both X and Y" in an all-Taylor playlist — a link that is not rare says nothing.
- Explanation "Both are on reputation" + did-you-know "X and Y share an album, reputation" — a did-you-know
  repeated its own card's answer.

Liked: the key card whose did-you-know was a Wikipedia fact about one of its songs (August at the Grammys).

## Rules

1. **Anchor in range.** An anchor card exists only when the anchor's value (or, for range anchors, part of its
   range) lies inside the playlist's own min–max of that measure (all measures of that unit from `measuresOf`).
   Outside the range the answer is obvious or the scale is absurd → no card. Fact anchors (`kind: fact`) unchanged.
2. **Not about its own artist.** Anchors get an optional `artist` field (the person/band the anchor is about).
   No anchor card when any of the card's songs is by that artist (case-insensitive match on the track artist).
   Set on `taylorSwiftBorn`, `stairwayLength` (Led Zeppelin), `bohemianLength` (Queen), `beatlesYears` (The Beatles).
3. **Rare links only.** A playlist-link did-you-know (same year / album / key / artist) only when the shared value
   covers at most `max(2, floor(20% of playlist tracks))` tracks. Config value, not a literal.
4. **No echo.** A did-you-know may not touch any fact of its own card either (links, maths, chorus, wiki,
   original). Anchor did-you-knows (touch nothing) unaffected. The clue keeps its payoff exemption.

## Guard

A single-artist fixture (≥ 15 tracks, one artist, years spread over ~18 years, several albums with 3+ songs each)
builds quizzes for many seeds; the test fails if any card breaks rules 1–4. Every future rule from play tests gets
a check here too.

## Addendum — one per kind (Michael, 2026-12-27)

5. **One of each kind per quiz.** At most one playlist link per relation (year, album, key, artist) and one
   sound-distance line and one walk line per quiz. A card that loses one falls through to its next candidate,
   a teaser, or nothing. Guard checks it.

## Addendum 2 — one card per song fact, clue rate (Michael, 2026-12-27)

Michael's second play test had no clue: card 10 was a tuning-note card (no clue family), and the clue-able cards
were blocked by overlapping cards (two "missing word" cards on the same "Daylight" chorus). Over 200 guard quizzes,
3.2 of 10 cards shared a song fact with another card and only 62% of quizzes got a clue.

6. **One card per song fact.** The picker skips a finding that shares a song fact (`sameFact` on `factsOf`) with a
   picked card. It is the last rule to relax, only when 10 cards can't be found otherwise.
7. **Clue rate.** The guard measures the share of quizzes with a planted clue over 200 seeds; it must be ≥ 80%
   (config/test constant). Picking stays unchanged by the arrange step.

## Addendum 3 — more clues (Michael chose option A, 2026-12-27)

Clue rate after rule 6 was 75%. To reach ≥ 80% without lowering the bar:
- **Key options mix modes:** `whichKey` distractors include at least one key of each mode when the playlist allows,
  so the mode clue can narrow (rule out ≥ 1, leave ≥ 2).
- **Fill-blank clue rejections:** find why the letter clue is rejected so often and fix the cause (not the check).
- **New clue — shared key:** "Remember: two songs in this playlist share a minor key." Rules out options in the
  other mode; names no song.
- **New clue — shortest / longest:** names a wrong option with its length rounded to whole minutes
  ("Remember: 'X' runs over 4 minutes."), ruling that option out. Never names the answer.

## Addendum 4 — fact anchors make no cards (Michael, 2026-12-27)

"Sound can't travel through the vacuum of space. Fact or fake?" names no song; the other phrasing ("while X
plays: …") ties a song on with no real link. Rule 8: anchors of `kind: fact` never make cards. They stay in the
library; their text may only show as a did-you-know where a later rule connects them (none does today).

## Addendum 5 — close calls only (Michael, 2026-12-27)

"A pro boxing round lasts 3 minutes. Does 'august', 'exile' and 'Call It What You Want' back to back last longer
than that?" — obvious. Two causes: `extremes()` measures (longest/shortest song, one track each) are marked
`perTrack: false`, so they widened the group range; and the range rule is playlist-wide, not per card.

- **Bug:** single-track extremes count as per-track for the range groups.
- **Rule 9 — close call per card:** amount anchors (duration, count, distance, span, rate) make a card only when
  every compared song measure is within `TEMPLATES.anchors.maxRatio` (2) of the anchor value: anchor/2 ≤ value ≤
  anchor×2 (range anchors: against the nearest range edge). Year anchors: range rule only. Guard rule 9 checks it.
