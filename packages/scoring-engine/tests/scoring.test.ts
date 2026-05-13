import { describe, it, expect } from 'vitest';
import { scoreFromEvents, extractFeatures, scoreSession } from '../src/index';
import { checkWebdriver } from '../src/rules/webdriver';
import { checkStraightLine } from '../src/rules/straightLine';
import { checkInstantClick } from '../src/rules/instantClick';
import { checkNoHover } from '../src/rules/noHover';
import { checkUnrealisticSpeed } from '../src/rules/unrealisticSpeed';
import type { BehaviorEvent, MouseMoveEvent, ClickEvent, KeyTimingEvent } from '@behave-bio/shared-types';

function makeMove(t: number, x: number, y: number, prevX = 0, prevY = 0, vel?: number): MouseMoveEvent {
  const dx = x - prevX;
  const dy = y - prevY;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return {
    sessionId: 's1', type: 'mousemove', ts: t,
    x, y, dx, dy, velocity: vel ?? dist / 100,
  };
}

function makeClick(t: number, x: number, y: number): ClickEvent {
  return { sessionId: 's1', type: 'click', ts: t, x, y, button: 0, target: 'button' };
}

function makeKey(t: number, category: KeyTimingEvent['keyCategory'], flightTime?: number): KeyTimingEvent {
  return { sessionId: 's1', type: 'keyup', ts: t, keyCategory: category, flightTime };
}

// Human-like events: natural curves, varied timing, hover before click
const humanEvents: BehaviorEvent[] = [
  makeMove(0,    100, 100, 0, 0, 0.3),
  makeMove(80,   115, 113, 100, 100, 0.25),
  makeMove(160,  130, 140, 115, 113, 0.35),
  makeMove(250,  158, 162, 130, 140, 0.28),
  makeMove(350,  195, 180, 158, 162, 0.40),
  makeMove(480,  220, 195, 195, 180, 0.22),
  makeMove(600,  230, 200, 220, 195, 0.15),
  makeClick(800, 230, 200),  // 200ms after last move — natural pause
  makeMove(950,  250, 220, 230, 200, 0.18),
  makeMove(1100, 270, 240, 250, 220, 0.20),
  makeKey(1200, 'alpha', 130),
  makeKey(1380, 'alpha', 145),
  makeKey(1570, 'alpha', 110),
  makeKey(1790, 'alpha', 160),
  { sessionId: 's1', type: 'scroll', ts: 2000, deltaY: 300, scrollY: 300 },
];

// Bot-like events: straight line, instant clicks, constant timing
function makeStraightBotEvents(): BehaviorEvent[] {
  const events: BehaviorEvent[] = [];
  // Perfect horizontal line at constant speed
  for (let i = 0; i < 20; i++) {
    events.push({
      sessionId: 's1', type: 'mousemove', ts: i * 100,
      x: i * 50, y: 200, dx: 50, dy: 0, velocity: 0.5,
    });
  }
  // Instant click: within 5ms of last move (ts=1900) → clickLatency = 5ms < 20ms
  events.push(makeClick(1905, 950, 200));
  // Perfectly uniform key timing: keydown+keyup pairs at constant 200ms intervals
  for (let i = 0; i < 6; i++) {
    events.push({ sessionId: 's1', type: 'keydown', ts: 2100 + i * 200, keyCategory: 'alpha' });
    events.push(makeKey(2150 + i * 200, 'alpha', 50));
  }
  return events;
}

describe('scoreFromEvents — human session', () => {
  it('classifies human events as Human or Suspicious (score ≤ 60)', () => {
    const result = scoreFromEvents(humanEvents, { webdriver: false });
    expect(result.score).toBeLessThanOrEqual(60);
    expect(['Human', 'Suspicious']).toContain(result.classification);
  });

  it('does not flag webdriver for human session', () => {
    const result = scoreFromEvents(humanEvents, { webdriver: false });
    const webdriverFactor = result.factors.find((f) => f.name === 'webdriver_detected');
    expect(webdriverFactor).toBeUndefined();
  });
});

describe('scoreFromEvents — bot session', () => {
  it('classifies obvious bot as Bot (score > 60)', () => {
    const botEvents = makeStraightBotEvents();
    const result = scoreFromEvents(botEvents, { webdriver: true });
    expect(result.score).toBeGreaterThan(60);
    expect(result.classification).toBe('Bot');
  });

  it('flags webdriver when true', () => {
    const botEvents = makeStraightBotEvents();
    const result = scoreFromEvents(botEvents, { webdriver: true });
    const factor = result.factors.find((f) => f.name === 'webdriver_detected');
    expect(factor).toBeDefined();
    expect(factor!.weight).toBe(40);
  });

  it('flags instant click for bot', () => {
    const botEvents = makeStraightBotEvents();
    const result = scoreFromEvents(botEvents, { webdriver: false });
    const factor = result.factors.find((f) => f.name === 'instant_click');
    expect(factor).toBeDefined();
  });

  it('flags straight line movement for bot', () => {
    const botEvents = makeStraightBotEvents();
    const result = scoreFromEvents(botEvents, { webdriver: false });
    const factor = result.factors.find((f) => f.name === 'straight_line_mouse');
    expect(factor).toBeDefined();
  });
});

describe('scoreFromEvents — score clamping', () => {
  it('score never exceeds 100', () => {
    const result = scoreFromEvents(makeStraightBotEvents(), { webdriver: true, headlessUA: true });
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it('score never goes below 0 with no events', () => {
    const result = scoreFromEvents([], { webdriver: false });
    expect(result.score).toBeGreaterThanOrEqual(0);
  });
});

describe('extractFeatures', () => {
  it('returns a flat record of numeric features', () => {
    const features = extractFeatures(humanEvents);
    expect(typeof features['avgMouseSpeed']).toBe('number');
    expect(typeof features['trajectoryLinearity']).toBe('number');
    expect(typeof features['totalEvents']).toBe('number');
    expect(features['totalEvents']).toBe(humanEvents.length);
  });

  it('returns zero features for empty event list', () => {
    const features = extractFeatures([]);
    expect(features['totalEvents']).toBe(0);
    expect(features['avgMouseSpeed']).toBe(0);
  });
});

const noMouseFeatures = { avgMouseSpeed: 0, movementVariance: 0, trajectoryLinearity: 0, clickLatency: 0, idleFrequency: 0, maxMouseSpeed: 0, speedStdev: 0 };
const noInteractionFeatures = { totalEvents: 5, sessionDurationMs: 1000, activityDensity: 5, focusLossRate: 0, hoverBeforeClickRatio: 0, avgClickInterval: 0 };

describe('scoreSession — direct feature map input', () => {
  it('scores correctly from a sparse feature map (exercises ?? 0 fallbacks)', () => {
    const result = scoreSession({}, { webdriver: false });
    expect(result.score).toBe(0);
    expect(result.classification).toBe('Human');
  });

  it('scores correctly with webdriver from feature map', () => {
    const result = scoreSession({}, { webdriver: true });
    expect(result.score).toBe(40);
    expect(result.classification).toBe('Suspicious');
  });

  it('scores bot with full feature map showing bot patterns', () => {
    const features = {
      avgMouseSpeed: 0.5, maxMouseSpeed: 0.5, speedStdev: 0,
      movementVariance: 0, trajectoryLinearity: 1.0,
      clickLatency: 5,
      idleFrequency: 0,
      avgFlightTime: 50, typingVariance: 0, burstCount: 0, keyIntervalStdev: 0,
      totalEvents: 50, sessionDurationMs: 10000, activityDensity: 5,
      focusLossRate: 0, hoverBeforeClickRatio: 0.1, avgClickInterval: 200,
    };
    const result = scoreSession(features, { webdriver: true });
    expect(result.score).toBeGreaterThan(60);
    expect(result.classification).toBe('Bot');
  });

  it('classification is Suspicious for mid-range score', () => {
    const result = scoreSession({}, { webdriver: true, headlessUA: false });
    // webdriver=40 → Suspicious (31-60)
    expect(result.classification).toBe('Suspicious');
  });
});

describe('individual rules — null returns (no data paths)', () => {
  it('checkWebdriver returns null when both flags are false', () => {
    expect(checkWebdriver({ webdriver: false, headlessUA: false })).toBeNull();
  });

  it('checkStraightLine returns null when no mouse data', () => {
    expect(checkStraightLine(noMouseFeatures)).toBeNull();
  });

  it('checkStraightLine returns null for natural curved movement', () => {
    expect(checkStraightLine({ ...noMouseFeatures, avgMouseSpeed: 0.3, movementVariance: 0.5, trajectoryLinearity: 0.4 })).toBeNull();
  });

  it('checkInstantClick returns null when clickLatency is 0 (no clicks)', () => {
    expect(checkInstantClick({ ...noMouseFeatures, avgMouseSpeed: 1, maxMouseSpeed: 2, speedStdev: 0.2 })).toBeNull();
  });

  it('checkNoHover returns null when totalEvents < 10', () => {
    expect(checkNoHover(noInteractionFeatures)).toBeNull();
  });

  it('checkNoHover returns null when hoverRatio is adequate', () => {
    expect(checkNoHover({ ...noInteractionFeatures, totalEvents: 50, hoverBeforeClickRatio: 0.8 })).toBeNull();
  });

  it('checkUnrealisticSpeed returns null when no mouse data', () => {
    expect(checkUnrealisticSpeed(noMouseFeatures)).toBeNull();
  });

  it('checkUnrealisticSpeed returns null for normal speed', () => {
    expect(checkUnrealisticSpeed({ ...noMouseFeatures, avgMouseSpeed: 0.3, maxMouseSpeed: 1.0 })).toBeNull();
  });

  it('headlessUA triggers webdriver rule', () => {
    const factor = checkWebdriver({ webdriver: false, headlessUA: true });
    expect(factor).not.toBeNull();
    expect(factor!.weight).toBe(40);
  });
});
