import type { PrismaClient } from '@prisma/client';
import type { BehaviorEvent } from '@behave-bio/shared-types';
import { extractFeatures, scoreSession } from '@behave-bio/scoring-engine';

const BEHAVIORAL_EVENT_TYPES = new Set(['mousemove', 'click', 'mousedown', 'mouseup', 'keydown', 'keyup', 'scroll']);
const MIN_BEHAVIORAL_EVENTS_TO_SCORE = 3;

// Debounce map: sessionId → timer
const pendingScores = new Map<string, ReturnType<typeof setTimeout>>();

export function scheduleScoring(
  sessionId: string,
  sessionMeta: { webdriver?: boolean; headlessUA?: boolean } | undefined,
  prisma: PrismaClient
): void {
  const existing = pendingScores.get(sessionId);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    pendingScores.delete(sessionId);
    scoreSessionNow(sessionId, sessionMeta, prisma).catch(console.error);
  }, 2000); // debounce 2s after last batch

  pendingScores.set(sessionId, timer);
}

export async function scoreSessionNow(
  sessionId: string,
  sessionMeta: { webdriver?: boolean; headlessUA?: boolean } | undefined,
  prisma: PrismaClient
): Promise<void> {
  const eventRows = await prisma.event.findMany({
    where: { sessionId },
    orderBy: { timestamp: 'asc' },
  });

  const events: BehaviorEvent[] = eventRows.map((row) =>
    JSON.parse(row.payload) as BehaviorEvent
  );

  const clientFlags = {
    webdriver: sessionMeta?.webdriver ?? false,
    headlessUA: sessionMeta?.headlessUA ?? false,
  };

  const features = extractFeatures(events);

  const behavioralEventCount = events.filter((event) => BEHAVIORAL_EVENT_TYPES.has(event.type)).length;

  if (behavioralEventCount < MIN_BEHAVIORAL_EVENTS_TO_SCORE) {
    await prisma.$transaction([
      prisma.feature.deleteMany({ where: { sessionId } }),
      prisma.feature.createMany({
        data: Object.entries(features).map(([featureName, featureValue]) => ({
          sessionId,
          featureName,
          featureValue: Number(featureValue),
        })),
      }),
      prisma.riskFactor.deleteMany({ where: { sessionId } }),
      prisma.session.update({
        where: { id: sessionId },
        data: {
          riskScore: null,
          classification: 'Unknown',
        },
      }),
    ]);
    return;
  }

  const result = scoreSession(features, clientFlags);

  // Persist features
  const transaction = [
    prisma.feature.deleteMany({ where: { sessionId } }),
    prisma.feature.createMany({
      data: Object.entries(features).map(([featureName, featureValue]) => ({
        sessionId,
        featureName,
        featureValue: Number(featureValue),
      })),
    }),
    prisma.riskFactor.deleteMany({ where: { sessionId } }),
    prisma.session.update({
      where: { id: sessionId },
      data: {
        riskScore: result.score,
        classification: result.classification,
      },
    }),
  ];

  if (result.factors.length > 0) {
    transaction.splice(
      3,
      0,
      prisma.riskFactor.createMany({
        data: result.factors.map((f) => ({
          sessionId,
          name: f.name,
          weight: f.weight,
          reason: f.reason,
          evidence: JSON.stringify(f.evidence),
        })),
      })
    );
  }

  await prisma.$transaction(transaction);
}
