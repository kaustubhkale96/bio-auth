import Fastify from 'fastify';
import cors from '@fastify/cors';
import prismaPlugin from './plugins/prisma';
import eventsRoute from './routes/events';
import sessionsRoute from './routes/sessions';

export async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(cors, {
    origin: ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:3002'],
    methods: ['GET', 'POST', 'OPTIONS'],
  });

  await app.register(prismaPlugin);
  await app.register(eventsRoute, { prefix: '/events' });
  await app.register(sessionsRoute, { prefix: '/sessions' });

  app.get('/healthz', async () => ({ status: 'ok' }));

  return app;
}
