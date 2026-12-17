# Phase 0 — Repo Skeleton Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A pnpm monorepo with `shared/` and `server/`, strict TS + ESLint rules, Vitest (unit + integration), an Express server whose `GET /health` reports Mongo + Redis, docker compose for both, `.claude/` rules/skills, GitHub CI, and a README — the base every later phase builds on.

**Architecture:** Express 5 app built by a factory (`createApp`) that receives its dependencies (health checks), so tests use fakes and `index.ts` wires real Mongo/Redis clients. Env is parsed once with Zod. One API error shape lives in `shared/`. Unit tests run offline; `*.int.test.ts` run against real containers (docker compose locally, GitHub `services` in CI).

**Tech Stack:** Node 22 · pnpm 10 workspaces · TypeScript ~6.0 strict, ESM · Express 5 · `mongodb` driver · `redis` (node-redis) · Zod 4 · Vitest 5 + supertest · ESLint 10 flat + typescript-eslint strictTypeChecked + @stylistic + Prettier · knip · tsx.

**Spec:** `docs/superpowers/specs/2026-12-16-playlist-quiz-design.md` (§3, §3.1–3.3, §10.1, §12 row 0)

## Global Constraints

- Source files ≤ 150 lines (`max-lines`, skip blanks + comments); `*.test.ts` ≤ 300.
- `curly: all`, `@stylistic/curly-newline: always`, blank line before every `return`, `id-length` min 2 (exceptions `i j x y a b _`, properties never).
- Module-level logic and utils are `function` declarations (portfolio `no-restricted-syntax` selector); `.utils.ts` holds functions only (no module-level `const`/`let`).
- No TS `enum`; fixed value sets are `as const` objects in `consts/*.consts.ts` with a derived type in `types/`.
- Every type/interface → `types/*.types.ts`; every module-level constant → `consts/` or `config/`; Zod → `schemas/*.schemas.ts`. A module named after its single export may skip the suffix.
- Tests sit next to the file under test. Unit suite offline, no API keys. Fakes, not mocks. Each test's name says the bug it catches.
- Never `git add -A`; stage files by name. Never commit on `main`. Commit and push only after Michael says "gate passed". Never merge.
- Secrets only in `.env` (gitignored); `.env.example` is committed. Claude never reads `.env`.
- No frontend in this phase: `pnpm-workspace.yaml` lists `shared` and `server` only; phase 8 adds `frontend`.
- No `build` step yet: the server runs with `tsx`. `typecheck` is the compile gate.

## Review Focus

1. **Mongo or Redis not running at startup** → server exits with a message naming the service and the URL *without credentials*, not an unhandled stack trace. → Task 4, `startServer` test.
2. **A dependency hangs (Redis frozen)** → `/health` answers within the ping timeout with that service `down` and status 503, never hangs. → Task 3 test.
3. **Malformed JSON body** → 400 with the shared error shape (`INVALID_JSON`), not Express's HTML page. → Task 3 test.
4. **Env errors leak secrets** → a bad `MONGO_URL` containing a password produces an error naming `MONGO_URL` but not the password. → Task 2 test.
5. **Unexpected error in a handler** → 500 with `INTERNAL` code and no stack trace in the body. → Task 3 test.

---

### Task 1: Workspace, TypeScript, ESLint, Prettier, Vitest, knip

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `.nvmrc` (`22`), `.gitignore`, `.prettierrc.json`, `.prettierignore`, `tsconfig.base.json`, `eslint.config.js`, `vitest.config.ts`, `knip.json`
- Create: `shared/package.json`, `shared/tsconfig.json`, `shared/src/index.ts`
- Create: `server/package.json`, `server/tsconfig.json`
- Create: `shared/src/consts/apiError.consts.ts`, `shared/src/types/apiError.types.ts`, `shared/src/schemas/apiError.schemas.ts`
- Test: `shared/src/schemas/apiError.schemas.test.ts`

**Interfaces:**
- Produces (from `@playlist-quiz/shared`, `exports: { ".": "./src/index.ts" }`, consumed as TS source):
  - `API_ERROR_CODE = { notFound: 'NOT_FOUND', invalidJson: 'INVALID_JSON', validation: 'VALIDATION', internal: 'INTERNAL' } as const`
  - `type ApiErrorCode` (derived), `interface ApiErrorBody { error: { code: ApiErrorCode; message: string; details?: unknown } }`
  - `apiErrorBodySchema` (Zod, `.strict()` on both levels)
- Root scripts: `lint` (`eslint .`, zero warnings via `--max-warnings 0`), `format`, `format:check`, `typecheck` (`pnpm -r typecheck`, each package `tsc --noEmit`), `test` (`vitest run --project unit`), `test:int` (`vitest run --project integration`), `knip`.

- [ ] **Step 1:** `git init -b main` in `playlist-quiz/`, then `git switch -c chore/phase-0-skeleton`. No commit on `main`.
- [ ] **Step 2:** Write root config. `tsconfig.base.json` copies hlid's compilerOptions (ES2023, Bundler resolution, `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `noEmit`). `eslint.config.js` = portfolio's config minus React/a11y/react-refresh, plus hlid's `curly-newline`/`brace-style`, with `max-lines` 150 (tests 300), the `.utils.ts` functions-only rule, `globals.node`, and `curly: all` re-enabled after Prettier. `vitest.config.ts` defines two projects: `unit` (include `**/src/**/*.test.ts`, exclude `**/*.int.test.ts`) and `integration` (include `**/*.int.test.ts`).
- [ ] **Step 3: Write the failing test** `apiError.schemas.test.ts`:
  - `accepts the canonical error body` → `{ error: { code: 'NOT_FOUND', message: 'x' } }` parses.
  - `rejects an unknown code so a typo can't reach clients` → `code: 'NOPE'` fails.
  - `rejects extra top-level keys so a stack trace can't ride along` → `{ error: {...}, stack: '…' }` fails.
- [ ] **Step 4:** `pnpm install && pnpm test` → FAIL (module not found).
- [ ] **Step 5:** Implement the consts/types/schema and re-export from `shared/src/index.ts`.
- [ ] **Step 6:** `pnpm test` → 3 PASS. `pnpm lint && pnpm typecheck && pnpm format:check && pnpm knip` → all clean.
- [ ] **Step 7: Prove the size rule bites.** Create a scratch `server/src/scratch.ts` with 151 non-blank lines; `pnpm lint` → `max-lines` error; delete the file.
- [ ] **Step 8:** Stage the files above by name (no commit yet).

### Task 2: Env parsing

**Files:**
- Create: `server/src/consts/env.consts.ts` (`NODE_ENV = { development, test, production }`), `server/src/types/env.types.ts`, `server/src/schemas/env.schemas.ts`, `server/src/config/loadEnv.ts`, `.env.example`
- Test: `server/src/config/loadEnv.test.ts`

**Interfaces:**
- Produces: `loadEnv(source: Record<string, string | undefined>): Env` where `interface Env { nodeEnv: NodeEnv; port: number; mongoUrl: string; redisUrl: string }`. Throws `EnvError` from `server/src/config/EnvError.ts`: `class EnvError extends Error { readonly fields: string[] }` (fields in the order the schema declares them).
- Defaults: `PORT` → `4000`, `NODE_ENV` → `development`. `MONGO_URL` must start with `mongodb://` or `mongodb+srv://`; `REDIS_URL` with `redis://` or `rediss://`.
- `.env.example`: `PORT=4000`, `MONGO_URL=mongodb://localhost:27017/playlist-quiz`, `REDIS_URL=redis://localhost:6379`.

- [ ] **Step 1: Write the failing tests** in `loadEnv.test.ts`:
  - `parses a valid env and coerces PORT to a number` → `port === 4100`.
  - `defaults PORT to 4000 and NODE_ENV to development`.
  - `names every missing variable, not just the first` → missing both URLs → `error.fields` equals `['MONGO_URL', 'REDIS_URL']`.
  - `rejects a non-numeric PORT` → fields `['PORT']`.
  - `never echoes a secret from a bad URL` → `MONGO_URL='http://user:hunter2@host'` → message contains `MONGO_URL`, does not contain `hunter2`.
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Implement. Build the message from Zod issue paths only — never from `issue.input` or received values.
- [ ] **Step 4:** `pnpm test` → PASS; lint/typecheck clean.
- [ ] **Step 5:** Stage.

### Task 3: App factory, health route, error handling

**Files:**
- Create: `server/src/consts/health.consts.ts` (`HEALTH_STATUS = { ok: 'ok', degraded: 'degraded' }`, `SERVICE_STATUS = { up: 'up', down: 'down' }`, `SERVICE_NAME = { mongo: 'mongo', redis: 'redis' }`), `server/src/types/health.types.ts`, `server/src/config/health.config.ts` (`HEALTH = { pingTimeoutMs: 1000 }`), `server/src/utils/async.utils.ts`, `server/src/routes/health.routes.ts`, `server/src/app/errorHandler.ts`, `server/src/app/createApp.ts`, `server/src/types/app.types.ts`
- Test: `server/src/utils/async.utils.test.ts`, `server/src/routes/health.routes.test.ts`, `server/src/app/errorHandler.test.ts`

**Interfaces:**
- Consumes: `API_ERROR_CODE`, `ApiErrorBody` from `@playlist-quiz/shared`.
- Produces:
  - `withTimeout<T>(work: Promise<T>, timeoutMs: number, label: string): Promise<T>` — rejects with `Error(\`${label} timed out after ${timeoutMs}ms\`)`; clears its timer either way. Reused by every later source client.
  - `interface HealthCheck { name: ServiceName; ping: () => Promise<void> }`
  - `interface HealthReport { status: HealthStatus; services: Record<ServiceName, ServiceStatus> }`
  - `createHealthRouter(checks: HealthCheck[], pingTimeoutMs: number): Router` — `GET /health`: pings all checks in parallel; 200 + `ok` when all up, 503 + `degraded` otherwise.
  - `interface AppDeps { healthChecks: HealthCheck[]; pingTimeoutMs: number }`, `createApp(deps: AppDeps): Express` — `express.json()`, health router, 404 handler, `errorHandler` last.
  - `errorHandler` maps: body-parser `SyntaxError` (`type === 'entity.parse.failed'`) → 400 `INVALID_JSON`; anything else → 500 `INTERNAL`, message `'Internal server error'`, error logged server-side. 404 → `NOT_FOUND`.

- [ ] **Step 1: Write the failing tests:**
  - `async.utils.test.ts`: `resolves when work finishes first`; `rejects with the label when work hangs` (fake timers, advance 1000ms).
  - `health.routes.test.ts` (supertest on `createApp` with fake checks, `pingTimeoutMs: 50`):
    - `reports ok when every service answers` → 200, `{ status: 'ok', services: { mongo: 'up', redis: 'up' } }`.
    - `reports degraded when one service throws` → 503, `mongo: 'down'`, `redis: 'up'`.
    - `does not hang when a service never answers` → redis ping is `new Promise(() => {})` → 503, `redis: 'down'`, response under 500ms.
  - `errorHandler.test.ts`:
    - `returns NOT_FOUND in the shared shape for unknown routes` → 404, body passes `apiErrorBodySchema`.
    - `returns INVALID_JSON for a malformed body instead of an HTML page` → `POST /health` with `'{bad'` and JSON content type → 400, `code: 'INVALID_JSON'`.
    - `hides stack traces on unexpected errors` → app with an extra test-only route that throws (mount through a small helper in the test file) → 500, `code: 'INTERNAL'`, body text does not contain `at ` stack frames.
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Implement. Install `express@5`, `@types/express`, `supertest`, `@types/supertest`.
- [ ] **Step 4:** `pnpm test` → PASS; lint/typecheck/knip clean.
- [ ] **Step 5:** Stage.

### Task 4: Mongo + Redis connections, startup, docker compose, integration test

**Files:**
- Create: `docker-compose.yml` (`mongo:8` on 27017 with named volume `mongo-data`; `redis:8` on 6379; both with healthchecks), `server/src/db/connectMongo.ts`, `server/src/cache/connectRedis.ts`, `server/src/app/startServer.ts`, `server/src/index.ts`, `server/src/utils/redactUrl.utils.ts`
- Test: `server/src/utils/redactUrl.utils.test.ts`, `server/src/app/startServer.test.ts`, `server/src/app/health.int.test.ts`
- Modify: `server/package.json` scripts `dev` (`tsx watch --env-file-if-exists=../.env src/index.ts`), `start` (`tsx --env-file-if-exists=../.env src/index.ts`)

**Interfaces:**
- Produces:
  - `connectMongo(url: string): Promise<MongoClient>` (connect + `ping`), `connectRedis(url: string): Promise<RedisClientType>`.
  - `redactUrl(url: string): string` — `mongodb://user:pw@host:27017/db` → `mongodb://***@host:27017/db`; unparsable → `'<invalid url>'`.
  - `interface StartDeps { env: Env; connectMongo: typeof connectMongo; connectRedis: typeof connectRedis }`, `startServer(deps: StartDeps): Promise<RunningServer>` where `interface RunningServer { close: () => Promise<void>; port: number }`. Builds the two `HealthCheck`s (`db.command({ ping: 1 })`, `redis.ping()`), calls `createApp`, listens. On a connect failure throws `Error(\`Could not connect to ${service} at ${redactUrl(url)}\`)`. `close` stops the HTTP server and both clients.
  - `index.ts`: `loadEnv(process.env)` → `startServer` → on `SIGINT`/`SIGTERM` call `close`; on startup error print the message (no stack) and `process.exit(1)`.

- [ ] **Step 1: Write the failing tests:**
  - `redactUrl.utils.test.ts`: `hides user and password`; `keeps urls without credentials unchanged`; `does not throw on garbage input`.
  - `startServer.test.ts` (fake connectors): `names the service and a redacted url when mongo is down` → fake `connectMongo` rejects → error message equals `Could not connect to mongo at mongodb://***@db:27017/x`, does not contain the password.
  - `health.int.test.ts`: `real mongo and redis report up` → `startServer` with real connectors and env from `process.env` (port `0`), `GET /health` → 200, `ok`; `close()` in `afterAll`.
- [ ] **Step 2:** `pnpm test` → FAIL (unit).
- [ ] **Step 3:** Implement. Install `mongodb`, `redis`, `tsx`.
- [ ] **Step 4:** `pnpm test` → PASS.
- [ ] **Step 5:** `docker compose up -d` then `MONGO_URL=mongodb://localhost:27017/playlist-quiz REDIS_URL=redis://localhost:6379 pnpm test:int` → PASS.
- [ ] **Step 6: Manual proof.** `cp .env.example .env` (Michael runs this; Claude never opens `.env`), `pnpm --filter server dev`, `curl -s localhost:4000/health` → `{"status":"ok","services":{"mongo":"up","redis":"up"}}`. `docker compose stop redis`, curl again → 503 with `"redis":"down"` within ~1s. `docker compose start redis`.
- [ ] **Step 7:** Stage.

### Task 5: `.claude/`, CI, dependabot, README

**Files:**
- Create: `CLAUDE.md`, `.claude/settings.json`, `.claude/rules/{code-style,naming-structure,workflow,testing,ai-agent,data-privacy}.md`, `.claude/skills/{pr-ready,phase-gate,run-evals}/SKILL.md`, `.github/workflows/ci.yml`, `.github/dependabot.yml`, `README.md`
- Modify: none

**Content decisions (implementer writes the prose, short and plain):**
- `CLAUDE.md`: one paragraph on the app, stack line, folder tree from spec §3.1, commands list (from Task 1 scripts + `docker compose up -d`, `pnpm --filter server dev`), links to each rule file.
- `rules/*`: exactly the content listed in spec §3.2 and §3.3; `workflow.md` adapts portfolio's workflow (branches, process, PR body lines `.claude:` / `README:` / `Verified:`, README-by-change-size table) minus the Showcase and screenshot parts, plus: one phase per PR, phase-gate before asking to commit, explicit staging.
- `skills/pr-ready`: portfolio's skill with these checks: `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm knip`, plus `pnpm test:int` when `db/`, `cache/`, `routes/` or `app/` changed. No showcase step.
- `skills/phase-gate`: output = files built (path + one line), what/why per key decision with the spec section it serves, the proof command run with its real output, 3 check questions, then stop and wait for "gate passed".
- `skills/run-evals`: lists eval suites, states expected cost per paid suite from spec §10, asks before any paid run, compares with the latest file in `server/evals/results/`, reports deltas. (Suites appear from phase 1 on; the skill says so.)
- `settings.json`: allow `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:*`, `pnpm format*`, `pnpm knip`, `pnpm vitest:*`, `pnpm eslint:*`, `docker compose ps`; PostToolUse hook from portfolio running `pnpm exec eslint --fix` on edited `.ts`/`.tsx`; deny `Read(.env)`, `Read(.env.*)` (except `.env.example`).
- `ci.yml`: portfolio's shape (`on: push main + pull_request`, `permissions: contents: read`, concurrency cancel). Jobs: `quality` (install frozen, format:check, lint, knip, typecheck, test) and `integration` (`needs: quality`, `services: mongo:8, redis:8` with health options, env `MONGO_URL`/`REDIS_URL`, `pnpm test:int`). Node from `.nvmrc`, pnpm cache.
- `dependabot.yml`: npm + github-actions, weekly, grouped minor/patch.
- `README.md`: short, casual. What it is (2–3 lines), status "phase 0: skeleton", run locally (docker compose, `.env` from example, dev, curl health), scripts table, link to the design doc.

- [ ] **Step 1:** Write the files.
- [ ] **Step 2: Verify the hook.** Edit any `.ts` file with a fixable lint issue (e.g. missing blank line before `return`) → hook fixes it.
- [ ] **Step 3: Verify CI locally.** `pnpm install --frozen-lockfile && pnpm format:check && pnpm lint && pnpm knip && pnpm typecheck && pnpm test && pnpm test:int` → all green.
- [ ] **Step 4:** Stage. Include `docs/superpowers/specs/2026-12-16-playlist-quiz-design.md` and this plan.

### Task 6: Phase gate, then commit + PR (only after approval)

- [ ] **Step 1:** Run the `phase-gate` skill (by hand, since it was just written): list files, explain decisions, run `pnpm test && pnpm test:int` and the `/health` curl, show real output, ask 3 questions. **Stop. Wait for "gate passed".**
- [ ] **Step 2 (needs Michael's OK, outward-facing):** create the GitHub repo (`gh repo create playlist-quiz --private`), and push one empty root commit to `main` so PRs have a base (`git switch main && git commit --allow-empty -m "chore: init" && git push -u origin main && git switch chore/phase-0-skeleton && git rebase main`). This is the only commit ever made on `main` directly.
- [ ] **Step 3:** Commit in task order on `chore/phase-0-skeleton` (each message ends with the `Co-Authored-By` attribution line):
  - `chore: pnpm workspace, strict ts, eslint rules, vitest`
  - `feat(server): zod env parsing with redacted errors`
  - `feat(server): app factory, health route, shared error shape`
  - `feat(server): mongo + redis startup and docker compose`
  - `chore: claude rules and skills, ci, readme`
- [ ] **Step 4:** Run `pr-ready`, show the PR title/body, wait for OK, then `git push -u origin chore/phase-0-skeleton` and `gh pr create --base main`. Michael merges after CI is green and sets branch protection on `main` (`quality` + `integration` required).
