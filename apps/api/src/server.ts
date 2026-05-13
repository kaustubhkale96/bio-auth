import { buildApp } from './app';

const PORT = Number(process.env.PORT ?? 3001);

const app = await buildApp();

try {
  await app.listen({ port: PORT, host: '0.0.0.0' });
  console.warn(`[API] Running on http://localhost:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
