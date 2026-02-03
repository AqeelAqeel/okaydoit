import type { FastifyInstance } from 'fastify';
import { instanceControl } from '../services/instance/instance-control.js';

export async function channelRoutes(app: FastifyInstance) {

  /**
   * Get all channel statuses for an agent
   */
  app.get<{ Params: { agentId: string } }>(
    '/:agentId/channels',
    async (req) => {
      const { agentId } = req.params;

      // Get the instance ID for this agent
      // In production, look up from database
      const instanceId = agentId; // For now, assume agentId === instanceId

      try {
        const status = await instanceControl.getChannelStatus(instanceId);
        return { channels: status };
      } catch (error) {
        return { channels: {}, error: String(error) };
      }
    }
  );

  /**
   * Initiate WhatsApp QR code login
   * Returns Server-Sent Events stream with QR updates
   */
  app.get<{ Params: { agentId: string } }>(
    '/:agentId/channels/whatsapp/qr',
    async (req, reply) => {
      const { agentId } = req.params;
      const instanceId = agentId;

      // Set SSE headers
      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      });

      // Stream QR code events
      for await (const event of instanceControl.initiateWhatsAppLogin(instanceId)) {
        const data = JSON.stringify(event);
        reply.raw.write(`data: ${data}\n\n`);

        if (event.type === 'connected' || event.type === 'error' || event.type === 'timeout') {
          break;
        }
      }

      reply.raw.end();
    }
  );

  /**
   * Poll-based QR code retrieval (for clients that can't use SSE)
   */
  app.get<{ Params: { agentId: string } }>(
    '/:agentId/channels/whatsapp/qr/poll',
    async (req) => {
      const { agentId } = req.params;
      const instanceId = agentId;

      return instanceControl.getWhatsAppQR(instanceId);
    }
  );

  /**
   * Check WhatsApp connection status
   */
  app.get<{ Params: { agentId: string } }>(
    '/:agentId/channels/whatsapp/status',
    async (req) => {
      const { agentId } = req.params;
      const instanceId = agentId;

      try {
        const status = await instanceControl.getChannelStatus(instanceId);
        const whatsapp = (status as Record<string, unknown>).whatsapp as Record<string, unknown> | undefined;
        return {
          connected: whatsapp?.connected || false,
          phoneNumber: whatsapp?.phoneNumber || null,
        };
      } catch {
        return { connected: false, phoneNumber: null };
      }
    }
  );

  /**
   * Web-based chat fallback
   * Send a message to the agent via HTTP
   */
  app.post<{
    Params: { agentId: string };
    Body: { message: string };
  }>(
    '/:agentId/chat',
    async (req) => {
      const { agentId } = req.params;
      const { message } = req.body;
      const instanceId = agentId;

      const response = await instanceControl.sendMessage(instanceId, message);
      return { response };
    }
  );

  /**
   * Get agent workspace (memory, goals, etc.)
   */
  app.get<{ Params: { agentId: string } }>(
    '/:agentId/workspace',
    async (req) => {
      const { agentId } = req.params;
      const instanceId = agentId;

      return instanceControl.getWorkspace(instanceId);
    }
  );

  /**
   * Update a workspace file
   */
  app.put<{
    Params: { agentId: string; filename: string };
    Body: { content: string };
  }>(
    '/:agentId/workspace/:filename',
    async (req, reply) => {
      const { agentId, filename } = req.params;
      const { content } = req.body;
      const instanceId = agentId;

      await instanceControl.updateWorkspaceFile(instanceId, filename, content);
      return reply.status(204).send();
    }
  );
}
