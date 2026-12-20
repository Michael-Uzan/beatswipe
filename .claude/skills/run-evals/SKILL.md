---
name: run-evals
description: Use to run the eval suites in server/evals/ — after any prompt, tool or model change, or when asked. Asks before any paid run and states the cost.
---

# Run evals

Suites live in `server/evals/`. Today the free import and enrich suites exist; the paid ones arrive in phases 5–6.

**Import (free, offline):** `pnpm eval:free` replays recorded playlists (`server/evals/datasets/import/recordings/`)
through the real import pipeline: YouTube client, title parser and Deezer matcher. Deezer answers are replayed from
`server/evals/datasets/import/deezer-searches.json`. Two scores against `labels.json`:

- parse: `bothCorrect` (artist and title right)
- match: `matchAccuracy` (right Deezer track, or correctly unmatched) and `falseMatchRate` (wrong track picked)

It fails if `bothCorrect` or `matchAccuracy` drops, or `falseMatchRate` rises, against
`server/evals/baselines/import.json`. `pnpm eval:free -- --save` also writes `server/evals/results/<date>-import.json`.

New playlists:

1. Michael runs `pnpm --filter server eval:record -- '<url>'` (needs his key; quote the URL in zsh).
2. Label the new videos by hand from the raw title/channel/description. Never copy the parser's output into labels.
3. `pnpm --filter server eval:record-deezer` records the Deezer searches the new videos need (public API, no key).
4. Check misses on Deezer with `curl`: `onDeezer: false` when the song isn't there, `acceptIsrcs` only when a
   right match has a differently spelled name.

Tune the matcher on the phase-1 playlists only. The two held-out playlists (`PLjzeyhEA84sQKuXp…`,
`PL7wr9BYcCCyNb0Ihq…`) are for checking. A wrong match is worse than no match, so false-match rate comes first.

**Enrich coverage (free, live network, manual):** `pnpm --filter server eval:enrich` replays the same recorded
playlists through import, takes each one's quiz tracks and enriches them against the real MusicBrainz, Deezer,
Wikipedia and LRCLIB (GetSongBPM only when its key is in `.env`; needs `.env` since env goes through `loadEnv`).
Not in CI, no baseline gate: live sources drift and rate-limit. Takes a few minutes (MusicBrainz is 1 req/s).
Reports per source found / notFound / failed, `trustedYearRate`, `chorusFoundRate`, and wiki precision against
`server/evals/datasets/enrich/wiki-labels.json` (isrc → right article title, or `null` when no song article
exists; labelled by hand from Wikipedia, never from the picker's output). Always writes
`server/evals/results/<date>-enrich.json`. Bars: wiki precision ≥ 0.9, chorus rate ≥ 0.6 — below that, look at
the printed misses and add `pickWikiArticle` / `extractChorus` test cases (invented lyrics only) before fixing.
`failed` is usually MusicBrainz's global "busy" 503 (each failure prints an `enrich <source> failed: …` line
with the cause); rerun before reading anything into it. Takes ~15 min with MusicBrainz's 2/6/15s backoff.
Covers are labelled with the original song's article when it has a section on the cover.

## 1. List

List the suites in `server/evals/` with what each measures and its cost (spec §10):

| Suite            | Cost           |
| ---------------- | -------------- |
| Import / match   | free           |
| Enrich coverage  | free (live)    |
| Card generation  | ~$0.05 (Haiku) |
| Judge            | ~$0.01         |
| Model comparison | ~$1            |

## 2. Ask

Free suites run straight away. **Before any paid suite, ask Michael and state the expected cost.** No answer, no
run. Never read `.env` to check for a key — if the run fails for a missing key, say so.

## 3. Run and compare

Run the suites, save to `server/evals/results/<YYYY-MM-DD>.json`, and compare with the latest earlier file in
that folder. Report deltas per metric (accuracy, false-accept rate, rejection rate by reason, tokens, $ per quiz,
latency), and call out anything that got worse. Headline number for the judge: false-accept rate.

## 4. Summary

A short table for the PR body / README. Don't commit the results file without approval.
