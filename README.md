# BehaveBio POC — Behavioral Biometrics SDK + Dashboard

A proof-of-concept behavioral biometrics platform demonstrating human vs bot differentiation through browser telemetry analysis.

## Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Generate Prisma client and create database
pnpm db:push

# 3. Start all services in parallel (3 terminals, or use pnpm dev)
pnpm --filter @behave-bio/api dev          # API on :3001
pnpm --filter @behave-bio/dashboard dev    # Dashboard on :3000
pnpm --filter @behave-bio/demo-site dev    # Demo site on :5173

# 4. (Optional) Seed with realistic data
pnpm seed
```

## Architecture

```
Demo Site (:5173)  →  SDK  →  POST /events  →  API (:3001)  →  SQLite
                                                     ↓
                                             Scoring Engine
                                                     ↓
                                              Dashboard (:3000)
```

## Packages

| Package | Purpose |
|---|---|
| `packages/sdk` | TypeScript browser SDK — captures telemetry, privacy-filtered |
| `packages/shared-types` | Shared event/session types across all apps |
| `packages/scoring-engine` | Pure heuristic scoring — no I/O, fully testable |
| `apps/api` | Fastify REST API — ingestion + scoring |
| `apps/dashboard` | Next.js dashboard — sessions, replay, heatmaps |
| `apps/demo-site` | Vite demo site — login, checkout, scroll pages |

## Bot Simulator

```bash
# Generate 5 clean-bot sessions (high risk score)
node scripts/bot-simulator.js --profile=clean-bot --count=5

# Profiles: clean-bot | noisy-bot | hybrid | human-ish
node scripts/bot-simulator.js --profile=human-ish --count=3
```

## Risk Scoring

| Score | Classification | Description |
|---|---|---|
| 0–30 | Human | Normal behavioral patterns |
| 31–60 | Suspicious | Some anomalies detected |
| 61–100 | Bot | Multiple bot indicators present |

**Heuristics:**
- WebDriver detected (+40)
- Straight-line mouse movement (+20)
- Constant keyboard timing (+20)
- Instant click latency (+15)
- No hover before click (+10)
- Unrealistic cursor speed (+20)

## Privacy

The SDK **never** captures:
- Passwords or form values
- Key characters (only timing + category)
- Clipboard contents
- Any PII

Only timing, coordinates, and metadata are collected.

## Running Tests

```bash
pnpm test
# or per-package:
pnpm --filter @behave-bio/scoring-engine test
pnpm --filter @behave-bio/sdk test
```

## Tech Stack

- **SDK**: TypeScript, tsup
- **API**: Fastify, Prisma, SQLite, Zod
- **Dashboard**: Next.js 14, Tailwind CSS, Recharts
- **Demo**: Vite + plain HTML
- **Testing**: Vitest
