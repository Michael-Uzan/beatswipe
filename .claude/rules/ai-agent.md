# AI agent

Applies from phase 5 (agent loop) on.

- The system prompt and the tool list are frozen so Claude's prompt cache keeps hitting. Per-request stuff
  (playlist, topic focus) goes in the user message.
- Any change to the prompt or tools bumps `promptVersion` and needs an eval run (`run-evals` skill) before the PR.
- No model swap without an eval comparing the two.
- Paid evals never run without asking first and stating the expected cost.
- Code owns the facts: every card's answer is checked against tool output from this run; the judge fails closed.
- The loop stays bounded: round cap, deadline and token budget all live in `config/`.
- Never send personal data to external APIs (Anthropic included).
