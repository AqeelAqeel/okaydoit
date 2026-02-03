import type { FastifyInstance } from 'fastify';
import { agentService } from '../services/agent/agent-service.js';
import { db } from '../db/index.js';

export async function agentRoutes(app: FastifyInstance) {

  /**
   * Create agent for user
   * POST /api/agents
   * Body: { userId: string }
   */
  app.post<{ Body: { userId: string } }>('/', async (req, reply) => {
    const { userId } = req.body;

    if (!userId) {
      return reply.status(400).send({ error: 'userId required' });
    }

    // Ensure user has a subscription (create trial if none)
    let subscription = await db.subscriptions.findByUserId(userId);
    if (!subscription) {
      subscription = await db.subscriptions.create({ userId, tier: 'trial' });
    }

    // Create or return existing agent
    const agent = await agentService.create(userId);

    return reply.status(201).send({
      id: agent.id,
      status: agent.status,
      gatewayUrl: agent.gateway_url,
      whatsappConnected: agent.whatsapp_connected,
    });
  });

  /**
   * Get agent status
   * GET /api/agents/:agentId
   */
  app.get<{ Params: { agentId: string } }>('/:agentId', async (req, reply) => {
    const agent = await agentService.getStatus(req.params.agentId);

    if (!agent) {
      return reply.status(404).send({ error: 'Agent not found' });
    }

    return {
      id: agent.id,
      userId: agent.user_id,
      status: agent.status,
      gatewayUrl: agent.gateway_url,
      whatsappConnected: agent.whatsapp_connected,
      whatsappPhone: agent.whatsapp_phone,
      telegramConnected: agent.telegram_connected,
      lastActiveAt: agent.last_active_at,
      error: agent.last_error,
    };
  });

  /**
   * Get agent by user ID
   * GET /api/agents/user/:userId
   */
  app.get<{ Params: { userId: string } }>('/user/:userId', async (req, reply) => {
    const agent = await agentService.getByUserId(req.params.userId);

    if (!agent) {
      return reply.status(404).send({ error: 'No agent for this user' });
    }

    return {
      id: agent.id,
      status: agent.status,
      gatewayUrl: agent.gateway_url,
      whatsappConnected: agent.whatsapp_connected,
    };
  });

  /**
   * Pause agent
   * POST /api/agents/:agentId/pause
   */
  app.post<{ Params: { agentId: string } }>('/:agentId/pause', async (req, reply) => {
    const agent = await agentService.pause(req.params.agentId);
    if (!agent) {
      return reply.status(404).send({ error: 'Agent not found' });
    }
    return { id: agent.id, status: agent.status };
  });

  /**
   * Resume agent
   * POST /api/agents/:agentId/resume
   */
  app.post<{ Params: { agentId: string } }>('/:agentId/resume', async (req, reply) => {
    const agent = await agentService.resume(req.params.agentId);
    if (!agent) {
      return reply.status(404).send({ error: 'Agent not found' });
    }
    return { id: agent.id, status: agent.status };
  });

  /**
   * Delete agent
   * DELETE /api/agents/:agentId
   */
  app.delete<{ Params: { agentId: string } }>('/:agentId', async (req, reply) => {
    await agentService.terminate(req.params.agentId);
    return reply.status(204).send();
  });
}
