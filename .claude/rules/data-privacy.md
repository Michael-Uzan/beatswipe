# Data & privacy

- Full song lyrics are never persisted. Raw lyrics live only in Redis with a 1h TTL; Mongo stores at most
  ≤25-word quotes and theme tags.
- Song audio: Mongo keeps at most two short clips per song, 1.7 and 2.3 seconds (`guessSongs`). The 30s preview
  and its link are never saved or cached, and no song clips go into git.
- Secrets live only in `.env` (gitignored). `.env.example` is committed with safe values.
- Claude never reads, prints or edits `.env` — Michael creates it from `.env.example`.
- Error messages and logs never include credentials: URLs go through `redactUrl`, env errors name the variable,
  never the value.
- Outbound User-Agent is the app name plus the public repo url (MusicBrainz and Wikimedia ask for a contact
  url). No email, no other personal info.
- Committed fixtures hold no lyrics (chorus stays `null`; `server/evals/cards/lyricsIn.ts` checks it). Copied
  Wikipedia text keeps its article URL next to it and the CC BY-SA credit in the README.
