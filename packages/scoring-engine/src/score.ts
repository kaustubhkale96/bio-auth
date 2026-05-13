import type { RiskFactorRecord, Classification } from '@behave-bio/shared-types';
import type { MouseFeatures } from './features/mouse';
import type { KeyboardFeatures } from './features/keyboard';
import type { InteractionFeatures } from './features/interaction';
import { checkWebdriver } from './rules/webdriver';
import { checkStraightLine } from './rules/straightLine';
import { checkLowTimingVariance } from './rules/timingVariance';
import { checkInstantClick } from './rules/instantClick';
import { checkNoHover } from './rules/noHover';
import { checkUnrealisticSpeed } from './rules/unrealisticSpeed';
import { extractMouseFeatures } from './features/mouse';
import { extractKeyboardFeatures } from './features/keyboard';
import { extractInteractionFeatures } from './features/interaction';
import type { BehaviorEvent } from '@behave-bio/shared-types';

export interface ScoringResult {
  score: number;
  classification: Classification;
  factors: RiskFactorRecord[];
  mouseFeatures: MouseFeatures;
  keyboardFeatures: KeyboardFeatures;
  interactionFeatures: InteractionFeatures;
}

export interface ClientFlags {
  webdriver: boolean;
  headlessUA?: boolean;
}

export function scoreSession(
  features: Record<string, number>,
  clientFlags: ClientFlags
): ScoringResult {
  // Reconstruct typed feature objects from flat map
  const mouse: MouseFeatures = {
    avgMouseSpeed: features['avgMouseSpeed'] ?? 0,
    maxMouseSpeed: features['maxMouseSpeed'] ?? 0,
    speedStdev: features['speedStdev'] ?? 0,
    movementVariance: features['movementVariance'] ?? 0,
    trajectoryLinearity: features['trajectoryLinearity'] ?? 0,
    clickLatency: features['clickLatency'] ?? 0,
    idleFrequency: features['idleFrequency'] ?? 0,
  };

  const keyboard: KeyboardFeatures = {
    avgFlightTime: features['avgFlightTime'] ?? 0,
    typingVariance: features['typingVariance'] ?? 0,
    burstCount: features['burstCount'] ?? 0,
    keyIntervalStdev: features['keyIntervalStdev'] ?? 0,
  };

  const interaction: InteractionFeatures = {
    totalEvents: features['totalEvents'] ?? 0,
    sessionDurationMs: features['sessionDurationMs'] ?? 0,
    activityDensity: features['activityDensity'] ?? 0,
    focusLossRate: features['focusLossRate'] ?? 0,
    hoverBeforeClickRatio: features['hoverBeforeClickRatio'] ?? 0,
    avgClickInterval: features['avgClickInterval'] ?? 0,
  };

  const ruleResults = [
    checkWebdriver(clientFlags),
    checkStraightLine(mouse),
    checkLowTimingVariance(keyboard),
    checkInstantClick(mouse),
    checkNoHover(interaction),
    checkUnrealisticSpeed(mouse),
  ];

  const factors = ruleResults.filter((r): r is RiskFactorRecord => r !== null);
  const rawScore = factors.reduce((sum, f) => sum + f.weight, 0);
  const score = Math.max(0, Math.min(100, rawScore));

  const classification = classifyScore(score);

  return { score, classification, factors, mouseFeatures: mouse, keyboardFeatures: keyboard, interactionFeatures: interaction };
}

function classifyScore(score: number): Classification {
  if (score <= 30) return 'Human';
  if (score <= 60) return 'Suspicious';
  return 'Bot';
}

// Convenience: score directly from raw events
export function scoreFromEvents(
  events: BehaviorEvent[],
  clientFlags: ClientFlags
): ScoringResult {
  const mouse = extractMouseFeatures(events);
  const keyboard = extractKeyboardFeatures(events);
  const interaction = extractInteractionFeatures(events);

  const features: Record<string, number> = {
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

  return scoreSession(features, clientFlags);
}
