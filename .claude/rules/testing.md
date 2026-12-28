# Testing

- TDD for pure logic: write the test, watch it fail, then write the code.
- `pnpm test` is offline: no network, no API keys, no real timers. Anything that talks to the outside is
  injected, and tests pass a fake (`FakeClaude`, fake source clients, fake health checks).
- Fakes, not mocks. Assert on what the code does, not on which functions were called.
- Each test's name says the bug it catches (`does not hang when a service never answers`, not `works`).
- Integration tests (`*.int.test.ts`) hit real Mongo + Redis via docker compose locally and GitHub `services`
  in CI. Run them when `db/`, `cache/`, `routes/` or `app/` change.
- Timeouts: use fake timers (`vi.useFakeTimers`) or a tiny config value — never a real multi-second sleep.
- Card tests cover awkward playlists, not just mixed ones: one artist only, a wide year span, and missing data
  (unknown year, duration 0, rank 0, reissue/re-recording). "The oldest/longest/most popular here" needs every
  song's value, or no card.
