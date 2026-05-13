import type { RiskFactorRecord } from '@behave-bio/shared-types';
import type { KeyboardFeatures } from '../features/keyboard';
import { THRESHOLDS } from '../thresholds';

export function checkLowTimingVariance(keyboard: KeyboardFeatures): RiskFactorRecord | null {
  // avgFlightTime === 0 or stdev === -1 means insufficient keyboard data
  if (keyboard.avgFlightTime === 0 || keyboard.keyIntervalStdev < 0) return null;

  const { keyIntervalStdev } = keyboard;

  if (keyIntervalStdev < THRESHOLDS.lowTimingVarianceStdev) {
    return {
      name: 'constant_timing',
      weight: 20,
      reason: 'Key-press timing is suspiciously uniform — humans have natural variation',
      evidence: {
        keyIntervalStdev: Math.round(keyIntervalStdev * 100) / 100,
        threshold: THRESHOLDS.lowTimingVarianceStdev,
      },
    };
  }

  return null;
}
