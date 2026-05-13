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

Open the demo site, enter a user name in the Session operator panel, interact
with the pages, or trigger `Sim Suspicious` / `Sim Bot`. The dashboard refreshes
automatically and also has a manual refresh button.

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
