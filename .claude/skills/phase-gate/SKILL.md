---
name: phase-gate
description: Use at the end of every build phase (spec §12), before asking to commit. Explains what was built, proves it works, asks 3 check questions, then stops until Michael says "gate passed".
---

# Phase gate

Each phase ends here. Nothing gets committed until Michael says **"gate passed"**.

Output, in this order:

## 1. Files built

Every new or changed file: path + one line on what it does. Group by folder. Tests included.

## 2. Decisions

For each key decision: what was done, why, and the spec section it serves (`§6.3`, `§9`…). Include every call
made where the spec or plan was silent or wrong, and what it costs if it's wrong.

## 3. Proof

Run the phase's proof from spec §12 (a test run, a curl / Postman request, a log) and paste the **real output** —
trimmed, never paraphrased. Always include `pnpm test`; add `pnpm test:int` if it touches db/cache/routes/app.

## 4. Check questions

Three questions that test whether Michael understands the phase — the why, not trivia. One should be about a
failure mode ("what happens if Redis hangs?").

## 5. Stop

Say: "Waiting for 'gate passed'." Then stop. Don't commit, don't push, don't start the next phase.
