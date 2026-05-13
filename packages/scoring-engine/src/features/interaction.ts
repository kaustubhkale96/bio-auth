import type { BehaviorEvent, MouseMoveEvent, ClickEvent } from '@behave-bio/shared-types';

export interface InteractionFeatures {
  totalEvents: number;
  sessionDurationMs: number;
  activityDensity: number;       // events per second
  focusLossRate: number;         // tab-switches per minute
  hoverBeforeClickRatio: number; // 0=never hovered, 1=always hovered
  avgClickInterval: number;      // avg ms between clicks
}

export function extractInteractionFeatures(events: BehaviorEvent[]): InteractionFeatures {
  if (events.length === 0) {
    return {
      totalEvents: 0,
      sessionDurationMs: 0,
      activityDensity: 0,
      focusLossRate: 0,
      hoverBeforeClickRatio: 0,
      avgClickInterval: 0,
    };
  }

  const timestamps = events.map((e) => e.ts).sort((a, b) => a - b);
  const sessionDurationMs = timestamps[timestamps.length - 1] - timestamps[0];
  const totalEvents = events.length;
  const activityDensity =
    sessionDurationMs > 0 ? (totalEvents / sessionDurationMs) * 1000 : 0;

  const focusLoss = events.filter((e) => e.type === 'visibilitychange' && (e as { hidden: boolean }).hidden).length;
  const focusLossRate = sessionDurationMs > 0 ? (focusLoss / sessionDurationMs) * 60_000 : 0;

  // Hover-before-click ratio
  const moves = events.filter((e): e is MouseMoveEvent => e.type === 'mousemove');
  const clicks = events.filter((e): e is ClickEvent => e.type === 'click');

  let hoveredClicks = 0;
  for (const click of clicks) {
    const recentMove = moves.find((m) => m.ts <= click.ts && click.ts - m.ts < 2000);
    if (recentMove) hoveredClicks++;
  }
  const hoverBeforeClickRatio = clicks.length > 0 ? hoveredClicks / clicks.length : 0;

  // Click interval
  const clickTimes = clicks.map((c) => c.ts).sort((a, b) => a - b);
  const clickIntervals: number[] = [];
  for (let i = 1; i < clickTimes.length; i++) {
    clickIntervals.push(clickTimes[i] - clickTimes[i - 1]);
  }
  const avgClickInterval =
    clickIntervals.length > 0
      ? clickIntervals.reduce((a, b) => a + b, 0) / clickIntervals.length
      : 0;

  return {
    totalEvents,
    sessionDurationMs,
    activityDensity,
    focusLossRate,
    hoverBeforeClickRatio,
    avgClickInterval,
  };
}
