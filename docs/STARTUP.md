# Startup Guide

This guide gets the BehaveBio POC running locally from a clean checkout.

## Prerequisites

- Node.js with Corepack or a global `pnpm` install.
- A terminal that can run PowerShell or standard shell commands.
- Ports available:
  - `3001` for the API
  - `3000` for the dashboard
  - `5173` for the demo site

The repository uses SQLite through Prisma. The local database file is ignored by
Git and is created from the Prisma schema.

## Environment

Create `.env` at the repo root if it does not already exist:

```env
DATABASE_URL="file:./dev.db"
```

Optional variables:

```env
PORT=3001
DEMO_API_KEY="demo-key"
NEXT_PUBLIC_API_URL="http://localhost:3001"
```

Defaults are already configured in code, so the minimal `.env` above is enough
for local development.

## First Run

Install dependencies:

```bash
pnpm install
```

Create/update the SQLite schema and generate Prisma Client:

```bash
pnpm db:push
```

Start services in three terminals:

```bash
pnpm --filter @behave-bio/api dev
pnpm --filter @behave-bio/dashboard dev
pnpm --filter @behave-bio/demo-site dev
```

Open:

- Demo site: `http://localhost:5173`
- Dashboard: `http://localhost:3000`
- API health check: `http://localhost:3001/healthz`

## Normal Demo Flow

1. Open `http://localhost:5173`.
2. Use the Session operator panel in the bottom-left corner.
3. Enter a user name and click `Link`.
4. Interact with Login, Checkout, or Scroll pages.
5. Wait a few seconds for SDK batching and scoring.
6. Open `http://localhost:3000`.
7. Use auto-refresh or click `Refresh` to fetch the latest sessions.

The dashboard shows:

- user id
- hostname
- session id
- event count
- duration
- risk score
- classification
- replay and heatmap data where available

## Simulating Bot and Suspicious Activity

From the demo site, use:

- `Sim Suspicious` to post a mixed human/bot-like session.
- `Sim Bot` to post a high-risk bot-like session.

Both simulations are linked to the currently entered user name and the current
hostname.

You can also use the CLI simulator:

```bash
node scripts/bot-simulator.js --profile=clean-bot --count=5
node scripts/bot-simulator.js --profile=noisy-bot --count=5
node scripts/bot-simulator.js --profile=hybrid --count=5
node scripts/bot-simulator.js --profile=human-ish --count=5
```

Seed a mixed data set:

```bash
pnpm seed
```

## Build and Test

Build everything:

```bash
pnpm build
```

Build individual apps/packages:

```bash
pnpm --filter @behave-bio/api build
pnpm --filter @behave-bio/dashboard build
pnpm --filter @behave-bio/demo-site build
pnpm --filter @behave-bio/sdk build
```

Run tests:

```bash
pnpm test
pnpm --filter @behave-bio/scoring-engine test
pnpm --filter @behave-bio/sdk test
```

## Database Tasks

Push schema changes:

```bash
pnpm db:push
```

Regenerate Prisma Client:

```bash
pnpm db:generate
```

Open Prisma Studio:

```bash
pnpm db:studio
```

Reset local data:

```bash
pnpm db:reset
```

## Troubleshooting

### Dashboard shows no data

Check the API first:

```bash
curl http://localhost:3001/healthz
```

Then check sessions:

```bash
curl "http://localhost:3001/sessions?limit=5"
```

If the API is reachable but sessions are empty, generate data from the demo site
or run:

```bash
pnpm seed
```

### Demo interactions do not appear

- Use `http://localhost:5173`, not a different host, unless CORS is updated.
- Wait at least four seconds; the SDK batches events.
- Interact enough to generate events, or click a simulation button.
- Confirm the API is running on `http://localhost:3001`.

### Prisma generate fails with EPERM on Windows

The API process may be holding Prisma engine files open. Stop the API dev server,
then run:

```bash
pnpm db:generate
```

Restart the API afterward.

### Port already in use

Stop the process using that port or change the app command. Default ports are:

- API: `3001`
- Dashboard: `3000`
- Demo site: `5173`

### Stopping services

If the services were started in terminals, press `Ctrl+C` in each terminal.
If they were started in the background, stop the related `pnpm`, `node`, `tsx`,
`next`, or `vite` process for this workspace.
