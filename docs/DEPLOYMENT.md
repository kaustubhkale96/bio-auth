# Deployment Guide

This project has three deployable services:

- API: long-running Fastify service with Prisma
- Dashboard: Next.js app
- Demo site: Vite static site

The easiest hosting setup is:

- API on Railway or Render
- Dashboard on Netlify or Vercel
- Demo site on Netlify

Netlify is a good fit for the dashboard and demo site. The API should run on a
Node hosting platform because it is a persistent Fastify server and uses Prisma.

## Production Shape

```text
Demo site  ->  API  <-  Dashboard
Netlify       Railway/Render    Netlify/Vercel
```

The API URL must be configured in both frontend apps.

## Environment Variables

API service:

```env
PORT=3001
DATABASE_URL="file:./dev.db"
DEMO_API_KEY="replace-with-a-long-random-value"
CORS_ORIGINS="https://your-dashboard.netlify.app,https://your-demo.netlify.app"
```

Dashboard:

```env
NEXT_PUBLIC_API_URL="https://your-api-host.example"
```

Demo site:

```env
VITE_API_URL="https://your-api-host.example"
```

For a real hosted environment, prefer Postgres over SQLite. This repo currently
uses SQLite, so hosted API deployments need a persistent disk/volume. Without
one, the API can still start, but data may disappear after redeploys.

## Recommended Option: Railway

Create three Railway services from the same GitHub repo. Railway supports
deploying multiple services from one monorepo by setting a service-specific
build and start command.

### API Service

Service settings:

```text
Root Directory: /
Build Command: pnpm install --frozen-lockfile && pnpm db:generate && pnpm --filter @behave-bio/api build
Start Command: pnpm --filter @behave-bio/api start
```

Variables:

```env
DATABASE_URL="file:/data/dev.db"
DEMO_API_KEY="replace-with-a-long-random-value"
CORS_ORIGINS="https://your-dashboard-url,https://your-demo-url"
```

Attach a Railway volume to the API service and mount it at:

```text
/data
```

Use this start command if the hosted SQLite database has not been created yet:

```text
pnpm db:push && pnpm --filter @behave-bio/api start
```

After deploy, verify:

```text
https://your-api-url/healthz
```

### Dashboard Service

Service settings:

```text
Root Directory: /
Build Command: pnpm install --frozen-lockfile && pnpm --filter @behave-bio/dashboard build
Start Command: pnpm --filter @behave-bio/dashboard start
```

Variables:

```env
NEXT_PUBLIC_API_URL="https://your-api-url"
```

### Demo Site Service

Service settings:

```text
Root Directory: /
Build Command: pnpm install --frozen-lockfile && pnpm --filter @behave-bio/demo-site build
Publish Directory: apps/demo-site/dist
```

Variables:

```env
VITE_API_URL="https://your-api-url"
```

## Netlify Setup

Use Netlify for the dashboard and demo site as two separate sites connected to
the same repository.

### Dashboard on Netlify

Build settings:

```text
Base directory: leave empty
Package directory: apps/dashboard
Build command: pnpm --filter @behave-bio/dashboard build
Publish directory: apps/dashboard/.next
```

Environment:

```env
NEXT_PUBLIC_API_URL="https://your-api-url"
```

Netlify's Next.js runtime handles the Next.js server output.

### Demo Site on Netlify

Build settings:

```text
Base directory: leave empty
Package directory: apps/demo-site
Build command: pnpm --filter @behave-bio/demo-site build
Publish directory: apps/demo-site/dist
```

Environment:

```env
VITE_API_URL="https://your-api-url"
```

## Render Setup

Render works well for the API when paired with either Postgres or a persistent
disk.

API web service:

```text
Runtime: Node
Build Command: pnpm install --frozen-lockfile && pnpm db:generate && pnpm --filter @behave-bio/api build
Start Command: pnpm db:push && pnpm --filter @behave-bio/api start
Health Check Path: /healthz
```

Variables:

```env
DATABASE_URL="file:/opt/render/project/src/storage/dev.db"
DEMO_API_KEY="replace-with-a-long-random-value"
CORS_ORIGINS="https://your-dashboard-url,https://your-demo-url"
```

Attach a persistent disk mounted at:

```text
/opt/render/project/src/storage
```

## Deploy Checklist

1. Push the repository to GitHub.
2. Deploy the API first.
3. Open `/healthz` and confirm it returns `{ "status": "ok" }`.
4. Deploy the dashboard with `NEXT_PUBLIC_API_URL`.
5. Deploy the demo site with `VITE_API_URL`.
6. Update API `CORS_ORIGINS` with the final dashboard and demo URLs.
7. Redeploy or restart the API.
8. Log in on the demo site, generate activity, then refresh the dashboard.

## Common Problems

### Dashboard cannot reach API

Check `NEXT_PUBLIC_API_URL`, API health, and CORS.

### Demo login works but events do not appear

Check `VITE_API_URL`, API CORS, and browser network requests to `POST /events`.

### API loses data after redeploy

Move from SQLite to Postgres, or use a provider disk/volume for the SQLite file.

### CORS error in browser console

Add the exact deployed dashboard and demo URLs to `CORS_ORIGINS`, separated by
commas, then restart the API.
