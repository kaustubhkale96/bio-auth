import type { KeyTimingEvent, BehaviorEvent } from '@behave-bio/shared-types';

export interface KeyboardFeatures {
  avgFlightTime: number;      // avg ms between keydown and keyup
  typingVariance: number;     // variance of inter-key intervals
  burstCount: number;         // rapid bursts (< 80ms between keys)
  keyIntervalStdev: number;   // stdev of intervals
}

function variance(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
}

export function extractKeyboardFeatures(events: BehaviorEvent[]): KeyboardFeatures {
  const keyUps = events.filter(
    (e): e is KeyTimingEvent => e.type === 'keyup' && e.flightTime != null
  );

  const keyDowns = events
    .filter((e): e is KeyTimingEvent => e.type === 'keydown')
    .map((e) => e.ts)
    .sort((a, b) => a - b);

  if (keyUps.length < 2 || keyDowns.length < 3) {
    return { avgFlightTime: 0, typingVariance: 0, burstCount: 0, keyIntervalStdev: -1 };
  }

  const flightTimes = keyUps.map((e) => e.flightTime!);
  const avgFlightTime = flightTimes.reduce((a, b) => a + b, 0) / flightTimes.length;

  // Inter-key intervals (keydown to keydown)
  const intervals: number[] = [];
  for (let i = 1; i < keyDowns.length; i++) {
    intervals.push(keyDowns[i] - keyDowns[i - 1]);
  }

  const typingVariance = variance(intervals);
  const mean = intervals.reduce((a, b) => a + b, 0) / (intervals.length || 1);
  const keyIntervalStdev = Math.sqrt(typingVariance);

  // Bursts: consecutive keydowns under 80ms
  let burstCount = 0;
  for (const interval of intervals) {
    if (interval < 80) burstCount++;
  }

  void mean;

  return { avgFlightTime, typingVariance, burstCount, keyIntervalStdev };
}
