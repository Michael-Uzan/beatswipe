# Workflow

## Branches

- **Never commit or push to `main`.** Every change lives on a branch cut from `origin/main`.
- Names: `feat/<topic>`, `fix/<topic>`, `chore/<topic>`, `refactor/<topic>`, `docs/<topic>`. kebab-case, short.
- One build phase (spec §12) per PR.

## Process

1. When asked to build something: say what you'll do, get a yes, then create the branch.
2. Non-trivial work: spec in `docs/superpowers/specs/`, plan in `docs/superpowers/plans/`.
3. Write the failing test first for logic.
4. Run the `phase-gate` skill at the end of each phase: files, decisions, proof, 3 check questions. Stop and
   wait for "gate passed".
5. Then the `pr-ready` skill: checks, rules/README review, PR draft.
6. **Never commit or push before Michael approves.** Stage files by name — never `git add -A` or `git add .`
   (Michael may be editing config in parallel).
7. After approval: commit (Conventional Commits), push, open the PR.
8. Never merge. Michael merges; CI must be green.

## Pull requests

```
git push -u origin <branch>
gh pr create --base main --title "<type>: <summary>" --body "<body>"
```

- Title: Conventional Commit style.
- Body: 1-3 short bullets on what changed, a `.claude:` line (what changed there, or "no changes needed"), a
  `README:` line (updated / checked / skipped, and why), then one `Verified:` line (only what actually ran).
  No essays, no template headings.

## README

| Change                                    | README                                                         |
| ----------------------------------------- | -------------------------------------------------------------- |
| Breaking change, new endpoint or phase    | Add a section or row; update the status line and folder lists. |
| Small feature or update to existing parts | Read the parts it touches, fix only what's now wrong.          |
| Bug fix                                   | Quick check that nothing is now wrong.                         |
| Refactor inside a file                    | Skip.                                                          |

## Don't

- Don't add a dependency without a reason in the PR body.
- Don't keep unused code or exports "for later" (knip fails CI).

A PostToolUse hook runs `eslint --fix` after every Edit/Write on `.ts(x)`; re-read a file before editing it
again. Needs `jq`.
