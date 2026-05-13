import { BehaviorSDK } from '@behave-bio/sdk';
import type { BehaviorEvent, EventBatch } from '@behave-bio/shared-types';

const API_KEY = 'demo-key';
const ENDPOINT = 'http://localhost:3001/events';
const USER_KEY = 'behave-bio-demo-user';

type SimulationProfile = 'suspicious' | 'bot';

function getUserId(): string {
  return localStorage.getItem(USER_KEY)?.trim() || 'demo-user';
}

function setUserId(userId: string): void {
  localStorage.setItem(USER_KEY, userId.trim() || 'demo-user');
}

function initSdk(): void {
  BehaviorSDK.stop();
  BehaviorSDK.init({
    apiKey: API_KEY,
    endpoint: ENDPOINT,
    userId: getUserId(),
    hostname: window.location.hostname,
    batchSize: 30,
    flushInterval: 4000,
    debug: true,
  });
}

function ensureControlPanel(): void {
  if (document.getElementById('behave-user-panel')) return;

  const panel = document.createElement('section');
  panel.id = 'behave-user-panel';
  panel.innerHTML = `
    <div class="bb-panel-title">Session operator</div>
    <label class="bb-label" for="bb-user-id">User name</label>
    <form class="bb-user-row" id="bb-user-form">
      <input id="bb-user-id" autocomplete="username" />
      <button type="submit">Link</button>
    </form>
    <div class="bb-meta">
      <span id="bb-session-id">Session: pending</span>
      <span>Host: ${window.location.hostname}</span>
    </div>
    <div class="bb-actions">
      <button type="button" id="bb-suspicious">Sim Suspicious</button>
      <button type="button" id="bb-bot">Sim Bot</button>
    </div>
    <div class="bb-message" id="bb-message">Ready</div>
  `;

  document.body.appendChild(panel);
  const style = document.createElement('style');
  style.textContent = `
    #behave-user-panel {
      position: fixed;
      left: 16px;
      bottom: 16px;
      z-index: 50;
      width: min(360px, calc(100vw - 32px));
      padding: 14px;
      border: 1px solid #2a2a2a;
      border-radius: 8px;
      background: #151515;
      box-shadow: 0 16px 40px rgb(0 0 0 / 0.35);
      color: #e5e5e5;
      font-family: system-ui, sans-serif;
    }
    .bb-panel-title {
      margin-bottom: 10px;
      color: #818cf8;
      font-family: monospace;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .bb-label {
      display: block;
      margin-bottom: 5px;
      color: #8b8b8b;
      font-size: 11px;
    }
    .bb-user-row {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 8px;
      margin-bottom: 10px;
    }
    .bb-user-row input {
      min-width: 0;
      height: 34px;
      border: 1px solid #2a2a2a;
      border-radius: 6px;
      background: #0f0f0f;
      color: #e5e5e5;
      padding: 0 10px;
      font-size: 13px;
      outline: none;
    }
    .bb-user-row input:focus {
      border-color: #818cf8;
    }
    #behave-user-panel button {
      height: 34px;
      border: 1px solid #3730a3;
      border-radius: 6px;
      background: #818cf8;
      color: #0f0f0f;
      padding: 0 10px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    #behave-user-panel button:hover {
      background: #6366f1;
    }
    .bb-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-top: 10px;
    }
    .bb-meta {
      display: grid;
      gap: 4px;
      color: #8b8b8b;
      font-family: monospace;
      font-size: 11px;
    }
    .bb-message {
      min-height: 16px;
      margin-top: 10px;
      color: #8b8b8b;
      font-family: monospace;
      font-size: 11px;
    }
  `;
  document.head.appendChild(style);

  const input = document.getElementById('bb-user-id') as HTMLInputElement;
  input.value = getUserId();

  document.getElementById('bb-user-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    setUserId(input.value);
    initSdk();
    updateStatus(`Linked to ${getUserId()}`);
  });

  document.getElementById('bb-suspicious')?.addEventListener('click', () => runSimulation('suspicious'));
  document.getElementById('bb-bot')?.addEventListener('click', () => runSimulation('bot'));
}

function updateStatus(message?: string): void {
  const sessionId = BehaviorSDK.getSessionId();
  const status = document.getElementById('status');
  if (status) {
    status.textContent = `SDK active - ${getUserId()} - ${sessionId?.slice(0, 8) ?? 'pending'}`;
    status.classList.add('active');
  }

  const sessionEl = document.getElementById('bb-session-id');
  if (sessionEl) sessionEl.textContent = `Session: ${sessionId?.slice(0, 12) ?? 'pending'}`;

  const messageEl = document.getElementById('bb-message');
  if (messageEl && message) messageEl.textContent = message;
}

async function runSimulation(profile: SimulationProfile): Promise<void> {
  const userId = getUserId();
  const sessionId = crypto.randomUUID();
  const events = profile === 'bot' ? generateBotEvents(sessionId) : generateSuspiciousEvents(sessionId);
  const body: EventBatch = {
    sessionId,
    apiKey: API_KEY,
    events,
    sessionMeta: {
      webdriver: profile === 'bot',
      headlessUA: false,
      userAgent: `${navigator.userAgent} DemoSimulation/${profile}`,
      userId,
      hostname: window.location.hostname,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      startedAt: events[0]?.ts ?? Date.now(),
    },
  };

  updateStatus(`Sending ${profile} simulation...`);
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    updateStatus(`Simulation failed: ${res.status}`);
    return;
  }

  updateStatus(`${profile} simulation linked to ${userId}`);
}

function generateBotEvents(sessionId: string): BehaviorEvent[] {
  const events: BehaviorEvent[] = [];
  const baseTs = Date.now() - 30_000;

  for (let i = 0; i < 30; i += 1) {
    events.push({
      sessionId,
      type: 'mousemove',
      ts: baseTs + i * 100,
      x: 100 + i * 30,
      y: 400,
      dx: 30,
      dy: 0,
      velocity: 0.3,
    });
  }

  events.push({ sessionId, type: 'click', ts: baseTs + 3000, x: 1000, y: 400, button: 0, target: 'button' });
  events.push({ sessionId, type: 'mousedown', ts: baseTs + 3000, x: 1000, y: 400, button: 0 });
  events.push({ sessionId, type: 'mouseup', ts: baseTs + 3000, x: 1000, y: 400, button: 0 });

  for (let i = 0; i < 10; i += 1) {
    events.push({ sessionId, type: 'keydown', ts: baseTs + 4000 + i * 200, keyCategory: 'alpha' });
    events.push({ sessionId, type: 'keyup', ts: baseTs + 4050 + i * 200, keyCategory: 'alpha', flightTime: 50 });
  }

  for (let i = 0; i < 5; i += 1) {
    events.push({ sessionId, type: 'scroll', ts: baseTs + 6000 + i * 500, deltaY: 300, scrollY: (i + 1) * 300 });
  }

  return events;
}

function generateSuspiciousEvents(sessionId: string): BehaviorEvent[] {
  const events: BehaviorEvent[] = [];
  const baseTs = Date.now() - 45_000;
  let x = 220;
  let y = 320;

  for (let i = 0; i < 18; i += 1) {
    const dx = Math.round(7 + Math.sin(i) * 4);
    const dy = Math.round(5 + Math.cos(i) * 3);
    x += dx;
    y += dy;
    events.push({ sessionId, type: 'mousemove', ts: baseTs + i * 90, x, y, dx, dy, velocity: 0.15 });
  }

  for (let i = 0; i < 20; i += 1) {
    events.push({
      sessionId,
      type: 'mousemove',
      ts: baseTs + 2000 + i * 100,
      x: 160 + i * 36,
      y: 260,
      dx: 36,
      dy: 0,
      velocity: 0.36,
    });
  }

  events.push({ sessionId, type: 'click', ts: baseTs + 4001, x: 900, y: 260, button: 0, target: 'button' });
  return events;
}

ensureControlPanel();
initSdk();
updateStatus();
