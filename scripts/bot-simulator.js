#!/usr/bin/env node
/**
 * Bot Simulator — generates synthetic behavioral sessions and posts them to the API.
 * Usage:
 *   node scripts/bot-simulator.js [--profile=clean-bot|noisy-bot|hybrid|human-ish] [--count=5] [--api=http://localhost:3001]
 */

import { randomUUID } from 'crypto';

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .filter((a) => a.startsWith('--'))
    .map((a) => {
      const [k, v] = a.slice(2).split('=');
      return [k, v ?? 'true'];
    })
);

const PROFILE = args.profile ?? 'clean-bot';
const COUNT = Number(args.count ?? 5);
const API = args.api ?? 'http://localhost:3001';
const API_KEY = args.apiKey ?? 'demo-key';

console.log(`\nBot Simulator — profile: ${PROFILE}, sessions: ${COUNT}, api: ${API}\n`);

const profiles = {
  'clean-bot': generateCleanBot,
  'noisy-bot': generateNoisyBot,
  'hybrid': generateHybrid,
  'human-ish': generateHumanIsh,
};

const generator = profiles[PROFILE] ?? profiles['clean-bot'];

for (let i = 0; i < COUNT; i++) {
  const sessionId = randomUUID();
  const events = generator(sessionId);
  await sendBatch(sessionId, events, PROFILE === 'human-ish' ? false : true);
  console.log(`  Session ${i + 1}/${COUNT}: ${sessionId.slice(0, 12)}… (${events.length} events)`);
  await sleep(200);
}

console.log('\nDone. Check the dashboard at http://localhost:3000\n');

// ── Generators ───────────────────────────────────────────────────────────────

function generateCleanBot(sessionId) {
  const events = [];
  const baseTs = Date.now() - 30_000;

  // Perfectly straight horizontal mouse movement
  for (let i = 0; i < 30; i++) {
    events.push({
      sessionId, type: 'mousemove',
      ts: baseTs + i * 100,
      x: 100 + i * 30, y: 400,
      dx: 30, dy: 0, velocity: 0.3,
    });
  }

  // Instant click (0ms after last move)
  events.push({ sessionId, type: 'click', ts: baseTs + 3000, x: 1000, y: 400, button: 0, target: 'button' });
  events.push({ sessionId, type: 'mousedown', ts: baseTs + 3000, x: 1000, y: 400, button: 0 });
  events.push({ sessionId, type: 'mouseup', ts: baseTs + 3000, x: 1000, y: 400, button: 0 });

  // Perfectly uniform key timing (zero variance)
  for (let i = 0; i < 10; i++) {
    events.push({ sessionId, type: 'keydown', ts: baseTs + 4000 + i * 200, keyCategory: 'alpha' });
    events.push({ sessionId, type: 'keyup', ts: baseTs + 4050 + i * 200, keyCategory: 'alpha', flightTime: 50 });
  }

  // Constant scroll
  for (let i = 0; i < 5; i++) {
    events.push({ sessionId, type: 'scroll', ts: baseTs + 6000 + i * 500, deltaY: 300, scrollY: (i + 1) * 300 });
  }

  return events;
}

function generateNoisyBot(sessionId) {
  // Like clean-bot but with small added random noise
  const events = generateCleanBot(sessionId);
  return events.map((e) => {
    if (e.type === 'mousemove') {
      return { ...e, x: e.x + jitter(3), y: e.y + jitter(3), velocity: e.velocity + jitter(0.05) };
    }
    if (e.type === 'keyup' && e.flightTime) {
      return { ...e, flightTime: e.flightTime + jitter(5) };
    }
    return e;
  });
}

function generateHybrid(sessionId) {
  // Half human-ish movement, then switches to bot pattern
  const events = [];
  const baseTs = Date.now() - 45_000;
  let x = 200, y = 300;

  for (let i = 0; i < 20; i++) {
    const angle = Math.PI * 0.3 + jitter(0.5);
    x += Math.cos(angle) * (8 + jitter(5));
    y += Math.sin(angle) * (4 + jitter(3));
    events.push({ sessionId, type: 'mousemove', ts: baseTs + i * (80 + jitter(30)), x: Math.round(x), y: Math.round(y), dx: Math.round(Math.cos(angle) * 8), dy: Math.round(Math.sin(angle) * 4), velocity: 0.12 + Math.random() * 0.2 });
  }

  // Switch to straight-line bot
  for (let i = 0; i < 20; i++) {
    events.push({ sessionId, type: 'mousemove', ts: baseTs + 2000 + i * 100, x: 100 + i * 40, y: 200, dx: 40, dy: 0, velocity: 0.4 });
  }

  events.push({ sessionId, type: 'click', ts: baseTs + 4001, x: 900, y: 200, button: 0, target: 'button' });

  return events;
}

function generateHumanIsh(sessionId) {
  const events = [];
  const baseTs = Date.now() - 60_000;
  let x = 300, y = 350;
  let lastMouseTs = baseTs;

  // Curved natural movement
  for (let i = 0; i < 40; i++) {
    const angle = Math.PI * 0.2 + Math.sin(i * 0.4) * 0.8 + jitter(0.3);
    const speed = 6 + jitter(4);
    x += Math.cos(angle) * speed;
    y += Math.sin(angle) * speed;
    const elapsed = 60 + jitter(40);
    lastMouseTs += elapsed;
    events.push({ sessionId, type: 'mousemove', ts: lastMouseTs, x: Math.round(x), y: Math.round(y), dx: Math.round(Math.cos(angle) * speed), dy: Math.round(Math.sin(angle) * speed), velocity: speed / elapsed });
  }

  // Natural pause then click
  const clickTs = lastMouseTs + 350 + jitter(100);
  events.push({ sessionId, type: 'click', ts: clickTs, x: Math.round(x), y: Math.round(y), button: 0, target: 'button' });

  // Natural typing
  let kts = clickTs + 800;
  const intervals = [145, 162, 110, 180, 130, 155, 140, 175, 120, 168];
  for (const interval of intervals) {
    events.push({ sessionId, type: 'keydown', ts: kts, keyCategory: 'alpha' });
    const flight = 80 + jitter(40);
    events.push({ sessionId, type: 'keyup', ts: kts + flight, keyCategory: 'alpha', flightTime: flight });
    kts += interval + jitter(20);
  }

  // Natural scroll with pauses
  let scrollY = 0;
  for (let i = 0; i < 8; i++) {
    const delta = 100 + jitter(80);
    scrollY += delta;
    events.push({ sessionId, type: 'scroll', ts: kts + i * (400 + jitter(200)), deltaY: delta, scrollY });
  }

  return events;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function jitter(range) {
  return (Math.random() - 0.5) * 2 * range;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function sendBatch(sessionId, events, isBot) {
  const body = JSON.stringify({
    sessionId,
    apiKey: API_KEY,
    events,
    sessionMeta: {
      webdriver: isBot && PROFILE === 'clean-bot',
      headlessUA: false,
      userAgent: isBot ? 'Mozilla/5.0 (compatible; BotSimulator/1.0)' : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      viewport: { width: 1280, height: 800 },
      startedAt: events[0]?.ts ?? Date.now(),
    },
  });

  try {
    const res = await fetch(`${API}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`API rejected event batch with ${res.status}: ${text}`);
    }
  } catch (err) {
    console.error(`  [ERROR] ${err.message}`);
    if (err.cause?.code === 'ECONNREFUSED') {
      console.error('  Is the API running? Start it with: pnpm --filter @behave-bio/api dev');
    }
    process.exit(1);
  }
}
