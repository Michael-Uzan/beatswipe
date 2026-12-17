# Naming & structure

## Where things go

| What                    | Where                       |
| ----------------------- | --------------------------- |
| types / interfaces      | `types/*.types.ts`          |
| fixed value sets        | `consts/*.consts.ts`        |
| tuning values           | `config/*.config.ts`        |
| zod schemas             | `schemas/*.schemas.ts`      |
| pure helpers            | `utils/*.utils.ts`          |
| shared with frontend    | `shared/src/`               |
| one external API client | `server/src/sources/<api>/` |

- A module named after its one main export skips the suffix (`loadEnv.ts`, `createApp.ts`, `runAgentLoop.ts`).
- Global folders hold what's shared. A file used by one module sits next to it, with the suffix.
- Tests sit next to the file they test: `foo.ts` → `foo.test.ts`; integration tests are `*.int.test.ts`.
- One API error shape, from `@playlist-quiz/shared` (`ApiErrorBody`, `API_ERROR_CODE`).

## Patterns

- Factories take their dependencies (`createApp(deps)`, `startServer(deps)`) so tests pass fakes.
- Env is parsed once with Zod in `config/loadEnv.ts`; nothing else reads `process.env`.
- Every outbound call has a timeout from `config/` (`withTimeout` in `utils/async.utils.ts`).
