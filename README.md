# API Idempotency Demo

Retries should not create duplicates. This small Node.js service shows the
idempotency-key pattern I use in backend work: the client sends an
`Idempotency-Key` header, the first request executes and its response is
stored, and any retry with the same key replays the stored response instead
of running the operation again. Published 22 December 2026.

## Behaviour
- Same key + same payload → original response replayed (`Idempotent-Replay: true`),
  the order is created exactly once.
- Same key + different payload → `409 Conflict` (key reuse is a client bug).
- No key on a mutating request → `400`, so clients cannot opt out by accident.
- Keys expire after 24h (in-memory store here; use Redis/Postgres in production).

## Run
```bash
node src/server.js     # POST /orders with Idempotency-Key header
node --test            # tests
```
