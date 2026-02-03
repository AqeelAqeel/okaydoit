import type { FastifyInstance } from 'fastify';
import { VastService } from '../services/provisioning/vast-service.js';

export async function provisioningRoutes(app: FastifyInstance) {
  const vastService = new VastService();

  // List available GPU offers
  app.get('/offers', async (req) => {
    const { tier } = req.query as { tier?: string };
    return vastService.listOffers(tier);
  });

  // Get current instance status
  app.get<{ Params: { instanceId: string } }>('/instances/:instanceId', async (req) => {
    return vastService.getInstanceStatus(req.params.instanceId);
  });

  // Health check for a running instance
  app.get<{ Params: { instanceId: string } }>('/instances/:instanceId/health', async (req) => {
    return vastService.checkHealth(req.params.instanceId);
  });
}
