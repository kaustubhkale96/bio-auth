import type { FastifyPluginAsync } from 'fastify';
import type {
  SessionSummary,
  SessionDetail,
  ReplayData,
  FeatureRecord,
  RiskFactorRecord,
} from '@behave-bio/shared-types';
import { scoreSessionNow } from '../services/scoring';

const sessionsRoute: FastifyPluginAsync = async (fastify) => {
  // GET /sessions?classification=Bot&page=1&limit=20
  fastify.get('/', async (request) => {
    const query = request.query as {
      classification?: string;
      page?: string;
      limit?: string;
    };
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
    const skip = (page - 1) * limit;

    const where = query.classification
      ? { classification: query.classification }
      : {};

    const [sessions, total] = await Promise.all([
      fastify.prisma.session.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
        include: { _count: { select: { events: true } } },
      }),
      fastify.prisma.session.count({ where }),
    ]);

    const summaries: SessionSummary[] = sessions.map((s) => ({
      id: s.id,
      userId: s.userId,
      hostname: s.hostname,
      startedAt: s.startedAt.toISOString(),
      endedAt: s.endedAt?.toISOString() ?? null,
      riskScore: s.riskScore,
      classification: s.classification as SessionSummary['classification'],
      createdAt: s.createdAt.toISOString(),
      eventCount: s._count.events,
      durationMs: s.endedAt
        ? s.endedAt.getTime() - s.startedAt.getTime()
        : Date.now() - s.startedAt.getTime(),
    }));

    return { sessions: summaries, total };
  });

  // GET /sessions/:id
  fastify.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    const { id } = request.params;

    const session = await fastify.prisma.session.findUnique({
      where: { id },
      include: {
        features: true,
        riskFactors: true,
        _count: { select: { events: true } },
      },
    });

    if (!session) return reply.code(404).send({ error: 'Session not found' });

    const detail: SessionDetail = {
      id: session.id,
      userId: session.userId,
      hostname: session.hostname,
      startedAt: session.startedAt.toISOString(),
      endedAt: session.endedAt?.toISOString() ?? null,
      riskScore: session.riskScore,
      classification: session.classification as SessionDetail['classification'],
      createdAt: session.createdAt.toISOString(),
      eventCount: session._count.events,
      durationMs: session.endedAt
        ? session.endedAt.getTime() - session.startedAt.getTime()
        : Date.now() - session.startedAt.getTime(),
      features: session.features.map(
        (f): FeatureRecord => ({ featureName: f.featureName, featureValue: f.featureValue })
      ),
      riskFactors: session.riskFactors.map(
        (r): RiskFactorRecord => ({
          name: r.name,
          weight: r.weight,
          reason: r.reason,
          evidence: JSON.parse(r.evidence) as Record<string, unknown>,
        })
      ),
    };

    return detail;
  });

  // GET /sessions/:id/replay
  fastify.get<{ Params: { id: string } }>('/:id/replay', async (request, reply) => {
    const { id } = request.params;

    const session = await fastify.prisma.session.findUnique({ where: { id } });
    if (!session) return reply.code(404).send({ error: 'Session not found' });

    const events = await fastify.prisma.event.findMany({
      where: { sessionId: id, type: { in: ['mousemove', 'click', 'scroll'] } },
      orderBy: { timestamp: 'asc' },
    });

    const sessionStart = session.startedAt.getTime();
    const sessionEnd = session.endedAt?.getTime() ?? Date.now();

    type ParsedEvent = {
      type: string;
      x?: number;
      y?: number;
      dx?: number;
      dy?: number;
      button?: number;
      deltaY?: number;
      scrollY?: number;
      width?: number;
      height?: number;
    };

    const replay: ReplayData = {
      sessionId: id,
      durationMs: sessionEnd - sessionStart,
      viewport: { width: 1280, height: 800 },
      points: [],
      clicks: [],
      scrolls: [],
    };

    for (const event of events) {
      const payload = JSON.parse(event.payload) as ParsedEvent;
      const t = event.timestamp.getTime() - sessionStart;

      if (event.type === 'mousemove' && payload.x != null && payload.y != null) {
        replay.points.push({ t, x: payload.x, y: payload.y });
      } else if (event.type === 'click' && payload.x != null && payload.y != null) {
        replay.clicks.push({ t, x: payload.x, y: payload.y, button: payload.button ?? 0 });
      } else if (event.type === 'scroll' && payload.deltaY != null) {
        replay.scrolls.push({ t, deltaY: payload.deltaY, scrollY: payload.scrollY ?? 0 });
      }
    }

    return replay;
  });

  // POST /sessions/:id/end — signal session end
  fastify.post<{ Params: { id: string } }>('/:id/end', async (request, reply) => {
    const { id } = request.params;
    const session = await fastify.prisma.session.findUnique({ where: { id } });
    if (!session) return reply.code(404).send({ error: 'Session not found' });

    await fastify.prisma.session.update({
      where: { id },
      data: { endedAt: new Date() },
    });

    if (session.riskScore == null || session.classification == null) {
      await scoreSessionNow(id, undefined, fastify.prisma);
    }

    return reply.code(200).send({ ended: true });
  });
};

export default sessionsRoute;
