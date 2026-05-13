import type { MouseMoveEvent, ClickEvent, BehaviorEvent } from '@behave-bio/shared-types';

export interface MouseFeatures {
  avgMouseSpeed: number;        // px/ms average velocity
  movementVariance: number;     // variance of direction angles (radians²)
  trajectoryLinearity: number;  // 0=random, 1=perfectly straight
  clickLatency: number;         // avg ms between last move and click
  idleFrequency: number;        // idle gaps per minute (>500ms with no events)
  maxMouseSpeed: number;        // peak velocity px/ms
  speedStdev: number;           // stdev of velocities
}

function variance(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
}

function stdev(values: number[]): number {
  return Math.sqrt(variance(values));
}

export function extractMouseFeatures(events: BehaviorEvent[]): MouseFeatures {
  const moves = events.filter((e): e is MouseMoveEvent => e.type === 'mousemove');
  const clicks = events.filter((e): e is ClickEvent => e.type === 'click');

  if (moves.length < 2) {
    return {
      avgMouseSpeed: 0,
      movementVariance: 0,
      trajectoryLinearity: 0,
      clickLatency: 0,
      idleFrequency: 0,
      maxMouseSpeed: 0,
      speedStdev: 0,
    };
  }

  const velocities = moves.map((m) => m.velocity).filter((v) => v > 0);
  const avgMouseSpeed = velocities.reduce((a, b) => a + b, 0) / (velocities.length || 1);
  const maxMouseSpeed = Math.max(...velocities, 0);

  // Direction angles between consecutive moves
  const angles: number[] = [];
  for (let i = 1; i < moves.length; i++) {
    const dx = moves[i].dx;
    const dy = moves[i].dy;
    if (dx !== 0 || dy !== 0) {
      angles.push(Math.atan2(dy, dx));
    }
  }

  const movementVariance = variance(angles);

  // Trajectory linearity: 1 - normalized angle variance
  const maxVariance = Math.PI * Math.PI;
  const trajectoryLinearity = Math.max(0, 1 - movementVariance / maxVariance);

  // Click latency: time between last mousemove before each click and the click
  const latencies: number[] = [];
  for (const click of clicks) {
    const prevMove = [...moves].reverse().find((m) => m.ts <= click.ts);
    if (prevMove) latencies.push(click.ts - prevMove.ts);
  }
  const clickLatency = latencies.length
    ? latencies.reduce((a, b) => a + b, 0) / latencies.length
    : 0;

  // Idle frequency
  const sortedTs = moves.map((m) => m.ts).sort((a, b) => a - b);
  const totalDurationMs = sortedTs[sortedTs.length - 1] - sortedTs[0];
  let idleCount = 0;
  for (let i = 1; i < sortedTs.length; i++) {
    if (sortedTs[i] - sortedTs[i - 1] > 500) idleCount++;
  }
  const idleFrequency = totalDurationMs > 0 ? (idleCount / totalDurationMs) * 60_000 : 0;

  return {
    avgMouseSpeed,
    movementVariance,
    trajectoryLinearity,
    clickLatency,
    idleFrequency,
    maxMouseSpeed,
    speedStdev: stdev(velocities),
  };
}
