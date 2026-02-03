import type { FastifyInstance } from 'fastify';
import { agentRoutes } from './agents.js';
import { provisioningRoutes } from './provisioning.js';
import { webhookRoutes } from './webhooks.js';
import { onboardingRoutes } from './onboarding.js';
import { channelRoutes } from './channels.js';

export async function registerRoutes(app: FastifyInstance) {
  // Agent lifecycle
  app.register(agentRoutes, { prefix: '/api/agents' });

  // Channel management (WhatsApp QR, chat, workspace)
  app.register(channelRoutes, { prefix: '/api/agents' });

  // GPU provisioning
  app.register(provisioningRoutes, { prefix: '/api/provisioning' });

  // Incoming webhooks (WhatsApp, etc.)
  app.register(webhookRoutes, { prefix: '/webhooks' });

  // User onboarding & integration setup
  app.register(onboardingRoutes, { prefix: '/api/onboarding' });
}
