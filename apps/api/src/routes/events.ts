import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import type { EventBatch } from '@behave-bio/shared-types';
import { scheduleScoring } from '../services/scoring';

const DEMO_API_KEY = process.env.DEMO_API_KEY ?? 'demo-key';

const eventSchema = z.object({
  type: z.string(),
  ts: z.number(),
  sessionId: z.string(),
}).passthrough();

const batchSchema = z.object({
  sessionId: z.string().min(1),
  apiKey: z.string().min(1),
  events: z.array(eventSchema).min(1).max(200),
  sessionMeta: z.object({
    webdriver: z.boolean(),
    userAgent: z.string(),
    userId: z.string().trim().min(1).max(120).optional(),
    hostname: z.string().trim().min(1).max(255).optional(),
    viewport: z.object({ width: z.number(), height: z.number() }),
    startedAt: z.number(),
    headlessUA: z.boolean().optional(),
  }).optional(),
});

const eventsRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: EventBatch }>('/', async (request, reply) => {
    const parsed = batchSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Invalid payload', details: parsed.error.flatten() });
    }

    const { sessionId, apiKey, events, sessionMeta } = parsed.data;

    if (apiKey !== DEMO_API_KEY) {
      return reply.code(401).send({ error: 'Invalid API key' });
    }

    // Upsert session
    await fastify.prisma.session.upsert({
      where: { id: sessionId },
      create: {
        id: sessionId,
        userId: sessionMeta?.userId,
        hostname: sessionMeta?.hostname,
        endedAt: null,
        startedAt: sessionMeta?.startedAt
          ? new Date(sessionMeta.startedAt)
          : new Date(),
      },
      update: {
        userId: sessionMeta?.userId,
        hostname: sessionMeta?.hostname,
        endedAt: null,
      },
    });

    // Bulk insert events
    await fastify.prisma.event.createMany({
      data: events.map((e) => ({
        sessionId,
        type: e.type,
        timestamp: new Date(e.ts),
        payload: JSON.stringify(e),
      })),
    });

    // Async scoring — does not block response
    setImmediate(() => scheduleScoring(sessionId, sessionMeta, fastify.prisma));

    return reply.code(202).send({ accepted: events.length });
  });
};

export default eventsRoute;
