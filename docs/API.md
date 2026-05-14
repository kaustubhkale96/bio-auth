# API and Data Flow

Base URL:

```text
http://localhost:3001
```

## Health

```http
GET /healthz
```

Response:

```json
{ "status": "ok" }
```

## Ingest Events

```http
POST /events
Content-Type: application/json
```

Example payload:

```json
{
  "sessionId": "session-123",
  "apiKey": "demo-key",
  "events": [
    {
      "sessionId": "session-123",
      "type": "mousemove",
      "ts": 1778680000000,
      "x": 200,
      "y": 300,
      "dx": 4,
      "dy": 3,
      "velocity": 0.2
    }
  ],
  "sessionMeta": {
    "webdriver": false,
    "headlessUA": false,
    "userAgent": "Mozilla/5.0 ...",
    "userId": "alice",
    "hostname": "localhost",
    "viewport": { "width": 1280, "height": 800 },
    "startedAt": 1778680000000
  }
}
```

Response:

```json
{ "accepted": 1 }
```

Behavior:

- validates payload
- rejects invalid API keys
- upserts the session
- updates user id, hostname, and active session state from `sessionMeta`
- stores all events
- schedules async scoring

## List Sessions

```http
GET /sessions
GET /sessions?classification=Bot&page=1&limit=25
```

Response:

```json
{
  "sessions": [
    {
      "id": "session-123",
      "userId": "alice",
      "hostname": "localhost",
      "startedAt": "2026-05-13T13:00:00.000Z",
      "endedAt": "2026-05-13T13:00:08.000Z",
      "riskScore": 80,
      "classification": "Bot",
      "createdAt": "2026-05-13T13:00:01.000Z",
      "eventCount": 58,
      "durationMs": 8000
    }
  ],
  "total": 1
}
```

## Get Session Detail

```http
GET /sessions/:id
```

Returns the session summary plus:

- computed features
- risk factors

## Get Replay

```http
GET /sessions/:id/replay
```

Returns normalized replay data:

```json
{
  "sessionId": "session-123",
  "durationMs": 8000,
  "viewport": { "width": 1280, "height": 800 },
  "points": [],
  "clicks": [],
  "scrolls": []
}
```

Replay includes mousemove, click, and scroll events.

## End Session

```http
POST /sessions/:id/end
```

Response:

```json
{ "ended": true }
```

Behavior:

- sets `endedAt`
- triggers scoring when `riskScore` or `classification` is missing

## Event Types

Supported behavior events:

- `mousemove`
- `click`
- `mousedown`
- `mouseup`
- `keydown`
- `keyup`
- `scroll`
- `focus`
- `blur`
- `visibilitychange`
- `resize`

## Session Lifecycle

1. SDK creates a browser session id.
2. User id and hostname are attached as metadata.
3. SDK batches events.
4. API receives `POST /events`.
5. API upserts the session.
6. API inserts event rows.
7. API schedules scoring after the latest batch.
8. Scoring engine calculates features and risk factors.
9. API persists score, classification, features, and factors.
10. Dashboard fetches `/sessions` and `/sessions/:id`.

## Scoring Requirements

The API stores all supported event types, but classification requires at least
three behavioral events:

- `mousemove`
- `click`
- `mousedown`
- `mouseup`
- `keydown`
- `keyup`
- `scroll`

If a session only has lifecycle events such as `focus`, `blur`,
`visibilitychange`, or `resize`, the dashboard shows:

```json
{
  "riskScore": null,
  "classification": "Unknown"
}
```

This means there is not enough behavioral evidence yet, not that the user is
suspicious.

## Error Cases

| Status | Cause |
|---:|---|
| 400 | Invalid payload |
| 401 | Invalid API key |
| 404 | Session not found |
| 500 | Unexpected server/database error |
