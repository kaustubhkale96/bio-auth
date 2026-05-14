# BehaveBio POC

Behavioral biometrics proof of concept with a browser SDK, event ingestion API,
heuristic scoring engine, dashboard, and demo site.

The project shows how browser interaction telemetry can be collected with privacy
filters, scored for bot-like behavior, and reviewed in a dashboard with session
replay and heatmaps.

## Start Here

- [Startup Guide](docs/STARTUP.md) - install, configure, run, seed, and troubleshoot.
- [Project Documentation](docs/PROJECT.md) - architecture, packages, data model, and workflows.
- [API and Data Flow](docs/API.md) - endpoints, payloads, and session lifecycle.
- [Deployment Guide](docs/DEPLOYMENT.md) - Netlify, Railway, and Render hosting setup.

## Services

| Service | Command | URL |
|---|---|---|
| API | `pnpm --filter @behave-bio/api dev` | `http://localhost:3001` |
| Dashboard | `pnpm --filter @behave-bio/dashboard dev` | `http://localhost:3000` |
| Demo site | `pnpm --filter @behave-bio/demo-site dev` | `http://localhost:5173` |

## Quick Start

```bash
pnpm install
pnpm db:push

pnpm --filter @behave-bio/api dev
pnpm --filter @behave-bio/dashboard dev
pnpm --filter @behave-bio/demo-site dev
```

Open the demo site, enter a user id in the Demo login panel, and click `Login`.
That user id is linked to one browser session until `Close session` is clicked.
Interact with the pages, or trigger `Sim Suspicious` / `Sim Bot` after login.
The dashboard refreshes automatically and also has a manual refresh button.

## Useful Commands

```bash
pnpm seed
pnpm build
pnpm test
pnpm db:studio
```

## Privacy Boundary

The SDK does not capture form values, passwords, clipboard contents, or actual
key characters. It collects event timing, event types, coordinates, sanitized
targets, viewport, user id, hostname, and basic client heuristics.

## Scoring Note

Sessions with fewer than three behavioral events are shown as `Unknown` with no
risk score. This usually means the session only has lifecycle events such as
focus/blur, not enough mouse, click, keyboard, or scroll data to classify.
