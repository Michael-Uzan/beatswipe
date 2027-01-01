# Weak cards fix: design

Small fix between phase 4 and phase 5. Branch `fix/weak-cards`, one PR.

## Why

The phase 4 proof quizzes showed two cards that aren't worth playing: the chorus word card prints its own
answer, and the parent card's false version is often far off. Reading the code turned up a third: the "which
choruses mention…" multi card can mark a right answer wrong.

**Goal:** you have to think about every one of these cards, and its answer can be proven from what we store.

## Rules

1. **Chorus word card hides the word.** `wordListMention` swipe blanks one listed word (every time it appears)
   and asks what kind of word it is.
   - Prompts: `One word is hidden in these chorus lyrics of {track}: "{blanked}". Is it {list}?` and
     `Chorus lyrics of {track}, with one word hidden: "{blanked}". The hidden word is {list}.`
   - Explanation: `The hidden word is "{word}".`
   - True: `{list}` is the word's own list. False: one of the other lists, picked at random.
   - No listed word in the stored lines → no card.
   - Hidden word also in the song's title → that word is skipped, because the title gives it away.
   - `one` leaves the numbers list: "you're the one" isn't a number.
2. **The multi card goes.** We store at most 25 words of a chorus, so "this one doesn't mention it" can't be proven.
3. **Parent card: false only when close.** True at 23+ years (as today), false at 14–20, no card otherwise.
4. **Siblings card: same.** True at 0–3 years (as today), false at 6–12, no card otherwise.

5. **Parent and siblings: as many true pairs as false.** Most playlists have many songs within 3 years of each
   other, so siblings came out True 117 times out of 122. Each check now offers equal numbers of both, and no card
   when the playlist can't make both. If one song sits in every true pair or every false pair, that side doesn't
   count: a lone old song is usually taken by another year card, and only the other answer would ever show. (Added 2026-12-28 after the proof run, Michael approved.)

The year limits live in `templates.config.ts`.

## Approaches

| Card | Picked | Not picked |
| --- | --- | --- |
| Chorus word swipe | Hide the word | Don't show the chorus (a "no" can't be proven); delete the card |
| Chorus word multi | Delete | Save matches from the full chorus (needs a re-enrich, bigger change) |
| Parent, siblings | Limit the false gap | Mark close gaps "near" (easy ones still show up) |

Michael picked these on 2026-12-28. Skipping title words and dropping `one` are Claude's calls.

## Cost

- One-era playlists get fewer parent cards; wide-era playlists get fewer siblings cards.
- Multi cards now come from shared key, shared writer and anchors only.

## Proof

- Unit tests: true and false hidden-word cards, the word never visible in the prompt, title word skipped, no
  listed word → no card, no multi card; parent and siblings at every limit (13/14/20/21/22/23 and 3/4/5/6/12/13).
- `quizGuard.test.ts` stays green, plus a check that no parent or siblings false card falls outside its range.
- `cards:sample` before and after: quizzes still reach 10 cards. The fixture has no lyrics, so the chorus card is
  checked by playing a live quiz.

## Out of scope

`fillBlank` keeps allowing title words, other cards' false ranges, and anything in phase 5.
