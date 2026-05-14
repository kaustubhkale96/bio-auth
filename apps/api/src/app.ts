import Fastify from 'fastify';
import cors from '@fastify/cors';
import prismaPlugin from './plugins/prisma';
import eventsRoute from './routes/events';
import sessionsRoute from './routes/sessions';

function getAllowedOrigins(): string[] {
  const configured = process.env.CORS_ORIGINS;
  if (configured) {
    return configured
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  }

  return ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:3002'];
}

export async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(cors, {
    origin: getAllowedOrigins(),
    methods: ['GET', 'POST', 'OPTIONS'],
  });

  await app.register(prismaPlugin);
  await app.register(eventsRoute, { prefix: '/events' });
  await app.register(sessionsRoute, { prefix: '/sessions' });

  app.get('/healthz', async () => ({ status: 'ok' }));

  return app;
}
