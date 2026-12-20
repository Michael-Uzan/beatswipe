---
name: pr-ready
description: Use before asking to commit or opening a PR in this repo. Runs the checks, compares the diff with the rules and README, and drafts the PR body.
---

# PR ready

Runs `.claude/rules/workflow.md` steps 5-6, then drafts the PR. It drafts and shows; it never commits, pushes or
merges.

Look at the whole change first: `git status` and `git diff origin/main` (plus `git diff --cached` for staged
work; untracked files aren't in the diff, so read them too).

## 1. Checks

```
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm knip
```

If anything in `server/src/db/`, `cache/`, `routes/` or `app/` changed, also run (needs `docker compose up -d`):

```
MONGO_URL=mongodb://localhost:27017/beatswipe REDIS_URL=redis://localhost:6379 YOUTUBE_API_KEY=ci-placeholder pnpm test:int
```

A failure stops here: fix it and start again.

## 2. Rules

Compare the diff with `CLAUDE.md` and `.claude/rules/`. Update what the change made wrong, delete what's stale or
already enforced by ESLint, and add a rule only if it would have prevented a real mistake in this change.

## 3. README

Pick the matching row in the README table in `workflow.md` and do what it says.

## 4. PR draft

Show Michael the title and body:

- Title: Conventional Commit style (`<type>: <summary>`, `!` for a breaking change).
- Body, no headings:

```
- <what changed, 1-3 short bullets>

.claude: <what changed there, or "no changes needed">
README: <updated / checked / skipped, and why>

Verified: <format, lint, typecheck, tests, test:int, knip: only what actually ran>

<attribution line>
```

A new dependency gets its reason in a bullet.

Then wait. Commit, push and `gh pr create` only after Michael approves.
