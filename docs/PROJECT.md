# Project Documentation

## Purpose

BehaveBio is a local proof of concept for behavioral biometrics. It collects
browser interaction telemetry, stores session events, scores sessions with a
heuristic engine, and displays results in a dashboard.

The POC is designed to demonstrate:

- browser SDK integration
- privacy-filtered event capture
- ingestion and storage
- bot/suspicious/human scoring
- dashboard monitoring
- user-to-session linking
- hostname visibility
- bot and suspicious activity simulation

## Monorepo Layout

```text
apps/
  api/          Fastify API for ingestion, sessions, replay, and scoring triggers
  dashboard/    Next.js dashboard for monitoring sessions and replay
  demo-site/    Vite demo pages and Demo login controls
packages/
  sdk/          Browser SDK for event collection and batching
  scoring-engine/
                Pure heuristic scoring logic
  shared-types/ Shared TypeScript event/session contracts
prisma/
  schema.prisma SQLite schema
scripts/
  seed.ts       Seeds mixed sessions through the API
  bot-simulator.js
                CLI synthetic session generator
```

## Architecture

```text
Demo Site
  |
  | login creates/reuses one user-linked session
  v
Browser SDK
  |
  | POST /events with userId, hostname, sessionId
  v
API
  |
  | stores Session and Event rows
  | schedules scoring
  v
Scoring Engine
  |
  | writes risk score, classification, features, factors
  v
Dashboard
```

## Runtime Services

| Service | Package | Port | Responsibility |
|---|---|---:|---|
| API | `@behave-bio/api` | `3001` | Ingest events, list sessions, serve replay data |
| Dashboard | `@behave-bio/dashboard` | `3000` | Overview, sessions table, replay, heatmap |
| Demo site | `@behave-bio/demo-site` | `5173` | User-linked browser activity and simulations |

## SDK

Package: `packages/sdk`

The SDK captures:

- mouse movement
- clicks
- mouse down/up
- key timing categories
- scroll behavior
- focus/blur
- visibility changes
- resize events

The SDK does not capture:

- passwords
- form values
- actual key characters
- clipboard content

Configuration:

```ts
BehaviorSDK.init({
  apiKey: 'demo-key',
  endpoint: 'http://localhost:3001/events',
  userId: 'alice',
  hostname: window.location.hostname,
  sessionId: 'existing-session-id',
  batchSize: 30,
  flushInterval: 4000,
  debug: true,
});
```

Events are queued and flushed by batch size, flush interval, or page visibility
changes.

## Demo Site

Package: `apps/demo-site`

The demo site contains static pages for interaction patterns:

- `index.html`
- `login.html`
- `checkout.html`
- `scroll.html`

`src/sdk-init.ts` injects a Demo login panel into every page. The panel:

- stores the entered user id and session id in `localStorage`
- initializes the SDK only after login
- keeps one user id linked to one session until `Close session`
- shows the active SDK session id
- shows the hostname
- triggers Suspicious and Bot simulations
- flushes the SDK and calls `POST /sessions/:id/end` when closing the session

Simulated activity is posted directly to the API with the same user id, session
id, and hostname as the active demo user.

## API

Package: `apps/api`

Main routes:

- `GET /healthz`
- `POST /events`
- `GET /sessions`
- `GET /sessions/:id`
- `GET /sessions/:id/replay`
- `POST /sessions/:id/end`

The API validates event batches with Zod, stores sessions/events with Prisma,
and schedules scoring asynchronously after ingestion. Closing a session also
forces scoring when the session does not already have a score/classification.

## Dashboard

Package: `apps/dashboard`

The dashboard provides:

- overview KPIs
- score distribution chart
- activity timeline chart
- recent sessions table
- sessions list with classification filters
- user id and hostname columns
- session detail page
- risk breakdown
- computed features
- mouse replay
- cursor heatmap
- auto-refresh and manual refresh controls

The dashboard reads from `NEXT_PUBLIC_API_URL`, defaulting to
`http://localhost:3001`.

## Scoring Engine

Package: `packages/scoring-engine`

The scoring engine is pure TypeScript and has no database or HTTP dependency.
It extracts behavioral features and applies rules.

Current risk factors:

| Factor | Weight |
|---|---:|
| WebDriver detected | 40 |
| Straight-line mouse movement | 20 |
| Constant keyboard timing | 20 |
| Instant click latency | 15 |
| No hover before click | 10 |
| Unrealistic cursor speed | 20 |

Classification bands:

| Score | Classification |
|---:|---|
| 0-30 | Human |
| 31-60 | Suspicious |
| 61-100 | Bot |

Scoring requires at least three behavioral events: mousemove, click, mousedown,
mouseup, keydown, keyup, or scroll. Sessions with fewer behavioral events still
store features, but their `riskScore` is `null` and `classification` is
`Unknown`.

## Data Model

Main Prisma models:

- `Session`
- `Event`
- `Feature`
- `RiskFactor`

`Session` includes:

- `id`
- `userId`
- `hostname`
- `startedAt`
- `endedAt`
- `riskScore`
- `classification`
- event, feature, and risk factor relations

`Event` stores the event type, timestamp, and privacy-filtered JSON payload.

## User and Host Linking

User id and hostname flow through:

1. Demo login panel.
2. SDK `BehaviorSDK.init()`.
3. SDK `sessionMeta`.
4. API `POST /events`.
5. Prisma `Session`.
6. Dashboard session tables and detail pages.

Older sessions may have `null` values for these fields.

The demo stores the active user id and session id in browser `localStorage`.
Reloading the page keeps the same user/session active. Clicking `Close session`
flushes pending SDK events, ends the session in the API, and clears the local
browser session state.

## Development Notes

- The demo Vite config aliases `@behave-bio/sdk` to SDK source so the demo can
  run without prebuilding the SDK.
- Prisma uses SQLite for local development.
- Dashboard pages are server-rendered and use `cache: 'no-store'`.
- Auto-refresh is implemented client-side with `router.refresh()`.
