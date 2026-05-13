import type { RiskFactorRecord } from '@behave-bio/shared-types';
import type { MouseFeatures } from '../features/mouse';
import { THRESHOLDS } from '../thresholds';

export function checkUnrealisticSpeed(mouse: MouseFeatures): RiskFactorRecord | null {
  const { maxMouseSpeed, avgMouseSpeed } = mouse;

  if (maxMouseSpeed === 0) return null;

  if (
    maxMouseSpeed > THRESHOLDS.unrealisticSpeedPxPerMs ||
    avgMouseSpeed > THRESHOLDS.unrealisticSpeedPxPerMs * 0.7
  ) {
    return {
      name: 'unrealistic_cursor_speed',
      weight: 20,
      reason: 'Cursor moves faster than humanly possible',
      evidence: {
        maxSpeedPxPerMs: Math.round(maxMouseSpeed * 100) / 100,
        avgSpeedPxPerMs: Math.round(avgMouseSpeed * 100) / 100,
        threshold: THRESHOLDS.unrealisticSpeedPxPerMs,
      },
    };
  }

  return null;
}
