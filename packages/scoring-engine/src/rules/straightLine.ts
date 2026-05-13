import type { RiskFactorRecord } from '@behave-bio/shared-types';
import type { MouseFeatures } from '../features/mouse';
import { THRESHOLDS } from '../thresholds';

export function checkStraightLine(mouse: MouseFeatures): RiskFactorRecord | null {
  if (mouse.avgMouseSpeed === 0) return null;

  const { movementVariance, trajectoryLinearity } = mouse;

  if (
    movementVariance < THRESHOLDS.straightLineAngleVariance &&
    trajectoryLinearity > 0.95
  ) {
    return {
      name: 'straight_line_mouse',
      weight: 20,
      reason: 'Mouse movement is suspiciously linear — bots often move in straight paths',
      evidence: {
        movementVariance: Math.round(movementVariance * 10000) / 10000,
        trajectoryLinearity: Math.round(trajectoryLinearity * 100) / 100,
        threshold: THRESHOLDS.straightLineAngleVariance,
      },
    };
  }

  return null;
}
