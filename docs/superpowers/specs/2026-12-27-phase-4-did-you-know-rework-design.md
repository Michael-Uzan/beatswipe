# Phase 4 rework — connected did-you-know, clue + payoff, fair cards

Status: approved by Michael 2026-12-27. Updates the card catalog spec
(`2026-12-22-phase-4-card-catalog-design.md`) §13 and parts of the card list. Comes before plan Task 15.

## Why

Michael played the template quiz on his own playlists (Iron Maiden heavy). Problems:

- Did-you-know facts with no link to the card: a key card got "Those 88 keys run from A0 up to C8…"
  (a random theory-world library fact), a song card got "Despite its length, it spent nine weeks at No. 1…"
  with no song named.
- Library `didYouKnow` texts are written as follow-ups to their anchor's `fact` ("Those 88 keys", "it"), so
  they make no sense anywhere else.
- Counting chorus words is not a human skill ("which chorus uses more than 6 different words?").
- Cards that need outside knowledge don't state it ("…it would be Millennial" — who knows Pew's years?).

What he liked: simple playlist comparisons ("X is the shortest song here"), shared key, fill-the-blank, and
anchor cards that state the outside fact on the card with a did-you-know on the same idea (Taylor Swift born
1989 → "her album *1989* is named after her birth year").

## Rules

1. **Never force a did-you-know.** A card may have none. One unconnected fact is worse than no fact.
2. **Connected means:** about the card's own song(s), its own anchor, or the thing the card is about.
   A same-topic fact about something else is not connected.
3. **Self-contained text:** every did-you-know names its subject. No leading "It / Its / Those / Despite its".
4. **No spoilers across the quiz:** a did-you-know may not reveal the answer of any card in the quiz, in any
   order — except the one planted clue (§Clue + payoff).
5. **State outside knowledge on the card** (the Taylor Swift pattern): if a card needs a fact the player
   can't get from the songs, the card text gives it first.

## Did-you-know order (replaces card catalog §13)

Per card, first one that exists, is connected, unseen in this quiz, and spoils nothing:

1. The card's own anchor `didYouKnow` (anchor cards only).
2. A Wikipedia hook sentence about the card's song — must name the song or get its label in front
   (`In "Bohemian Rhapsody", …` style), never a bare pronoun start.
3. A cover's original ("'X' is a cover of …"), as today.
4. **Playlist link:** a true relation to another song in this playlist — same release year, same album,
   same key, same artist. ("'Prowler '88' came out the same year as 'Wasted Years'.")
5. **Fun maths** from the songs' measures, anchor style ("Played back to back, these 3 songs last 17
   minutes — about a 1.4 km walk."). Reuses anchor measures; code computes it.
6. **Chorus line** from the card's song, labelled: `From "Caught Somewhere in Time": "…"`. Chorus only
   (no verse storage). Max the stored 2 lines / 25 words.
7. **Teaser** for a later card in this quiz, by topic, never by fact:
   "Coming up: a question about tempo. Listen to how fast these songs feel." One teaser per topic per quiz.
8. Nothing (`didYouKnow: null`).

The random library fallback and `FALLBACK_DID_YOU_KNOW` go away. Plain year/album/rank trivia stays out.

## Clue + payoff (one per quiz, when possible)

- Card 10 is the **payoff** card. One of cards 3–5 carries the **clue** as its did-you-know — the one whose
  own did-you-know is weakest (lowest in the order above, or none). A clue never replaces tier 1–2.
- Payoff candidates: template cards only (code-computed truth), with a clue generator for their check —
  year, length, key, chorus/fill-blank, shared album/artist families.
- **A clue narrows, never answers.** Code checks it is true, and for single/multi payoffs that it rules out
  at least one wrong option and leaves at least two options standing. Swipe payoffs: the clue is a related
  true relation that does not decide the statement alone.
- Without saying which card it is for. The reveal marks it `kind: hint` and the page labels it ("You earned a hint"),
  so the text no longer opens with "Remember" or "Hold on to this" as in these first examples:
  - fill-blank, blank word in the title → "Hold on to this: that chorus of 'Caught Somewhere in Time' keeps
    coming back to the song's own title."
  - key → "Remember: 'Fear of the Dark' sounds as dark as its name — it's in a minor key."
  - year, title has a misleading year → "Remember: 'Prowler '88' isn't from 1988, whatever the title says."
  - same album → "Remember: 'The Trooper' has a sibling in this playlist."
- No valid clue for any candidate → no clue that quiz (teasers still apply). Never force it.

## Card changes

- **Removed:** `fewWords`, `mostLove`, the "different words" chorus measure and every anchor pairing on
  `MEASURE_UNIT.chorusWords` (guitar strings vs chorus words). `mostLove` is my call: it is counting too.
- **Kept:** `fillBlank`, `sharedBlank`, `whichChorus`, `wordListMention`.
- **Outside knowledge stated:** every `generation` phrasing states the birth-year range
  ("Millennials were born 1981–1996. If 'X' were a person, would it be a Millennial?"). The builder audits the
  other checks for the same gap (US drinking age, CPR/house/running tempo ranges, parent/siblings gaps) and
  states the threshold on the card where it's missing.
- **Library texts:** all 17 approved anchor `didYouKnow` texts rewritten self-contained (name the subject).
  Michael reviews the rewrites in `docs/anchors.md` (wording only, facts unchanged).

## Built for phase 5 AI cards

- **Arrange step:** a new stage after `pickCards` — order cards, choose payoff (last) and clue (3–5),
  assign each card's did-you-know with the cross-quiz spoiler check, place teasers. It takes any stored
  card, template or AI, so phase 5 plugs in.
- **Facts as data:** spoiler checks and clues read structured facts per card (track × fact key, e.g.
  `Prowler '88 → year`), never card text. Template findings already carry `trackNumbers` + `usedFacts`;
  phase 5 AI cards must emit the same.
- **Did-you-know is per quiz:** assigned at arrange time and stored with the quiz's card, not baked into a
  reusable card body, so a pooled AI card never carries an old quiz's clue.

## Contract change

`revealSchema.didYouKnow` becomes nullable (rule 1). Shared schema + summary follow.

## Non-goals

- Verse lyrics, stream counts (Deezer rank has no unit — not shown as streams), new sources.
- AI cards (phase 5 — **hard stop before phase 5**, Michael plays and reviews first).

## Left to the builder

Exact wording tables for clues, teasers, playlist links and maths lines (2–4 phrasings each); which
measures feed fun maths; teaser text per topic; how the picker guarantees a payoff candidate can sit last
(swap order, don't change the picked set).
