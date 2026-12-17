# Playlist Quiz

Paste a YouTube playlist, get a 10-card quiz about the songs in it — swipe true/false, single choice, multi
select. Some cards come from plain templates (BPM, key, release year), the rest from Claude digging through
Wikipedia, credits and lyrics in a bounded tool loop, with code checking every fact before it reaches you.

**Status:** phase 0 — skeleton. Express server with a `/health` route, Mongo + Redis in docker, lint/test/CI.
No quiz yet.

## Run it locally

Needs Node 22, pnpm 10 and Docker.

```
pnpm install
docker compose up -d
cp .env.example .env
pnpm --filter server dev
curl -s localhost:4000/health
# {"status":"ok","services":{"mongo":"up","redis":"up"}}
```

Stop Redis (`docker compose stop redis`) and `/health` answers 503 with `"redis":"down"` within a second.

## Scripts

| Script           | What it does                                 |
| ---------------- | -------------------------------------------- |
| `pnpm lint`      | ESLint, zero warnings                        |
| `pnpm typecheck` | `tsc --noEmit` in every package              |
| `pnpm test`      | unit tests, offline                          |
| `pnpm test:int`  | integration tests against real Mongo + Redis |
| `pnpm knip`      | unused files, exports and deps               |
| `pnpm format`    | Prettier                                     |

## Layout

`shared/` holds Zod schemas and types both sides use; `server/` is the Express API. The frontend lands in
phase 8.

## Design

Full design and build phases: [docs/superpowers/specs/2026-12-16-playlist-quiz-design.md](docs/superpowers/specs/2026-12-16-playlist-quiz-design.md).
