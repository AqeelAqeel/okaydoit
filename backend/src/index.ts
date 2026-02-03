import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { config } from './config/index.js';
import { registerRoutes } from './api/routes.js';

// Extend Fastify request type to include rawBody
declare module 'fastify' {
  interface FastifyRequest {
    rawBody?: Buffer;
  }
}

const app = Fastify({
  logger: {
    level: config.logLevel,
    transport: {
      target: 'pino-pretty',
    },
  },
});

// Add raw body support for Stripe webhooks
app.addContentTypeParser(
  'application/json',
  { parseAs: 'buffer' },
  (req, body, done) => {
    // Store raw body for webhook signature verification
    req.rawBody = Buffer.isBuffer(body) ? body : Buffer.from(body);
    try {
      const json = JSON.parse(body.toString());
      done(null, json);
    } catch (err) {
      done(err as Error, undefined);
    }
  }
);

async function start() {
  await app.register(cors, {
    origin: config.corsOrigins,
    credentials: true,
  });

  await app.register(websocket);
  await registerRoutes(app);

  app.get('/health', async () => ({ status: 'ok', timestamp: Date.now() }));

  try {
    await app.listen({ port: config.port, host: '0.0.0.0' });
    console.log(`Server running on http://localhost:${config.port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
