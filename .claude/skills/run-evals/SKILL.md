---
name: run-evals
description: Use to run the eval suites in server/evals/ — after any prompt, tool or model change, or when asked. Asks before any paid run and states the cost.
---

# Run evals

Suites show up from phase 1 on (import/match first). Until `server/evals/` exists, say so and stop.

## 1. List

List the suites in `server/evals/` with what each measures and its cost (spec §10):

| Suite            | Cost           |
| ---------------- | -------------- |
| Import / match   | free           |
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
