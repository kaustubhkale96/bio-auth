import type { RiskFactorRecord } from '@behave-bio/shared-types';
import type { MouseFeatures } from '../features/mouse';
import { THRESHOLDS } from '../thresholds';

export function checkInstantClick(mouse: MouseFeatures): RiskFactorRecord | null {
  const { clickLatency } = mouse;

  if (clickLatency === 0) return null;

  if (clickLatency < THRESHOLDS.instantClickMs) {
    return {
      name: 'instant_click',
      weight: 15,
      reason: `Clicks happen within ${clickLatency.toFixed(0)}ms of movement — humans pause before clicking`,
      evidence: {
        clickLatencyMs: Math.round(clickLatency),
        threshold: THRESHOLDS.instantClickMs,
      },
    };
  }

  return null;
}
