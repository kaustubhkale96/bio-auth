import type { RiskFactorRecord } from '@behave-bio/shared-types';
import type { InteractionFeatures } from '../features/interaction';

export function checkNoHover(interaction: InteractionFeatures): RiskFactorRecord | null {
  const { hoverBeforeClickRatio, totalEvents } = interaction;

  // Only flag if there are enough events to be meaningful
  if (totalEvents < 10) return null;

  if (hoverBeforeClickRatio < 0.2) {
    return {
      name: 'no_hover_before_click',
      weight: 10,
      reason: 'Clicks occur without preceding mouse movement — humans naturally hover first',
      evidence: {
        hoverBeforeClickRatio: Math.round(hoverBeforeClickRatio * 100) / 100,
      },
    };
  }

  return null;
}
