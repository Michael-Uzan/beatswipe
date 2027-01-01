# BeatSwipe

A music quiz built from a YouTube playlist. Paste a playlist link, the server builds a 10-card quiz about those
songs (swipe true/false, single choice, multi select, and "guess the song" from a 2-second clip), and grades each
answer with an explanation and evidence.
About a third of the cards come from deterministic templates, the rest from Claude running in a bounded tool
loop. Design: [docs/superpowers/specs/2026-12-16-playlist-quiz-design.md](docs/superpowers/specs/2026-12-16-playlist-quiz-design.md).

## Stack

Node 22 · pnpm workspaces · TypeScript (strict, ESM) · Express 5 · MongoDB · Redis · Zod 4 · Vitest + supertest ·
ESLint (flat, strictTypeChecked) + Prettier · knip · tsx · docker compose. Frontend (React + Vite) comes in phase 8.

## Structure

```
shared/src/     schemas/ types/ consts/ — used by server and (later) frontend
server/src/
  app/          express app, startup, error middleware
  routes/       *.routes.ts (quiz: generate, answer, guess, cards/:cardId/clips/:n, summary)
  sources/      one folder per external API: http/ (fetchJson, throttle), youtube/, deezer/, musicbrainz/,
                getsongbpm/, wikipedia/, lrclib/ (+ cache decorators)
  import/       playlist url, title parsing, Deezer matcher, importPlaylist, manualMatch
  enrich/       enrichTrack (per-source runners, Mongo as cache), quiz-track pick, wiki pick, chorus, year
  templates/    card engine, no AI: anchors/ (reviewed facts), checks/, pick/, render/, wording/, factsOf,
                fingerprint, toQuizTrack
  places/       distances held against real places: buildComparisons, findComparison (data in config/places/)
  quiz/         buildQuiz, arrange/ (clues, did-you-know), generateQuiz, answerCard, gradeAnswer, summarizeQuiz
  guess/        "guess the song" card: pick songs, cut clips (audio/), blanks, check guesses, reveal facts
  prescan/ agent/ verify/ pool/   (later phases; prescan moved to phase 5)
  cache/        redis key-value store, readThrough, key builders
  db/           mongo stores (tracks, playlists, quizzes, guessSongs) behind interfaces + fakes, indexes
  config/       *.config.ts — tuning (timeouts, ratios, TTLs)
  consts/       *.consts.ts — fixed value sets
  types/        *.types.ts
  schemas/      *.schemas.ts — zod
  utils/        *.utils.ts — pure functions only
server/scripts/ places/ (fetches the places data), review-page generators
server/evals/   import/ + enrich/ + cards/ runners, datasets/ (recordings + labels), baselines/, results/
docs/superpowers/  specs and plans
```

## Commands

```
docker compose up -d       mongo + redis
pnpm --filter server dev   server on :4000 (reads ../.env)
pnpm lint                  ESLint, zero warnings
pnpm typecheck             tsc --noEmit in every package
pnpm test                  unit tests, offline
pnpm test:int              integration tests (needs docker compose + MONGO_URL/REDIS_URL)
pnpm knip                  unused files, exports, deps
pnpm format                Prettier write (format:check in CI)
pnpm eval:free             offline import eval vs baseline (-- --save writes results)
pnpm --filter server eval:record -- <url>   record a playlist (Michael, needs the key)
pnpm --filter server eval:record-deezer      record Deezer searches the eval needs (public, no key)
pnpm --filter server eval:enrich             enrichment coverage, live sources, ~15 min, not in CI
pnpm --filter server eval:record-enriched    record the enriched fixture for cards (keys + live sources)
pnpm cards:sample                            print sample quizzes from the fixture, with explanations
pnpm anchors:review                          regenerate docs/anchors.md from the anchor JSON
pnpm places:review                           regenerate docs/places.md from the places JSON
pnpm places:fetch                            refresh the places JSON from Wikidata + OSRM, live, manual
```

## Rules

- [Code style](.claude/rules/code-style.md)
- [Naming & structure](.claude/rules/naming-structure.md)
- [Workflow](.claude/rules/workflow.md)
- [Testing](.claude/rules/testing.md)
- [AI agent](.claude/rules/ai-agent.md)
- [Data & privacy](.claude/rules/data-privacy.md)
