import type { BehaviorEvent } from '@behave-bio/shared-types';
import { extractMouseFeatures, type MouseFeatures } from './mouse';
import { extractKeyboardFeatures, type KeyboardFeatures } from './keyboard';
import { extractInteractionFeatures, type InteractionFeatures } from './interaction';

export type { MouseFeatures, KeyboardFeatures, InteractionFeatures };

export interface SessionFeatures {
  mouse: MouseFeatures;
  keyboard: KeyboardFeatures;
  interaction: InteractionFeatures;
}

export function extractFeatures(events: BehaviorEvent[]): Record<string, number> {
  const mouse = extractMouseFeatures(events);
  const keyboard = extractKeyboardFeatures(events);
  const interaction = extractInteractionFeatures(events);

  return {
    avgMouseSpeed: mouse.avgMouseSpeed,
    maxMouseSpeed: mouse.maxMouseSpeed,
    speedStdev: mouse.speedStdev,
    movementVariance: mouse.movementVariance,
    trajectoryLinearity: mouse.trajectoryLinearity,
    clickLatency: mouse.clickLatency,
    idleFrequency: mouse.idleFrequency,
    avgFlightTime: keyboard.avgFlightTime,
    typingVariance: keyboard.typingVariance,
    burstCount: keyboard.burstCount,
    keyIntervalStdev: keyboard.keyIntervalStdev,
    totalEvents: interaction.totalEvents,
    sessionDurationMs: interaction.sessionDurationMs,
    activityDensity: interaction.activityDensity,
    focusLossRate: interaction.focusLossRate,
    hoverBeforeClickRatio: interaction.hoverBeforeClickRatio,
    avgClickInterval: interaction.avgClickInterval,
  };
}
