# Data & privacy

- Full song lyrics are never persisted. Raw lyrics live only in Redis with a 1h TTL; Mongo stores at most
  ≤25-word quotes and theme tags.
- Secrets live only in `.env` (gitignored). `.env.example` is committed with safe values.
- Claude never reads, prints or edits `.env` — Michael creates it from `.env.example`.
- Error messages and logs never include credentials: URLs go through `redactUrl`, env errors name the variable,
  never the value.
- MusicBrainz gets a generic app User-Agent with no personal info.
