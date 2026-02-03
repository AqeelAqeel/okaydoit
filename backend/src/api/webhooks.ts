import type { FastifyInstance } from 'fastify';
import { MessagingService } from '../services/messaging/messaging-service.js';

export async function webhookRoutes(app: FastifyInstance) {
  const messagingService = new MessagingService();

  // WhatsApp webhook verification
  app.get('/whatsapp', async (req, reply) => {
    const query = req.query as Record<string, string>;
    const mode = query['hub.mode'];
    const token = query['hub.verify_token'];
    const challenge = query['hub.challenge'];

    if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
      return reply.send(challenge);
    }
    return reply.status(403).send('Forbidden');
  });

  // WhatsApp incoming messages
  app.post('/whatsapp', async (req, reply) => {
    const payload = req.body as WhatsAppWebhookPayload;
    await messagingService.handleWhatsAppMessage(payload);
    return reply.status(200).send('OK');
  });

  // Telegram webhook
  app.post('/telegram', async (req, reply) => {
    const payload = req.body;
    await messagingService.handleTelegramMessage(payload);
    return reply.status(200).send('OK');
  });
}

interface WhatsAppWebhookPayload {
  object: string;
  entry: Array<{
    id: string;
    changes: Array<{
      value: {
        messaging_product: string;
        metadata: { phone_number_id: string };
        messages?: Array<{
          from: string;
          id: string;
          timestamp: string;
          type: string;
          text?: { body: string };
        }>;
      };
    }>;
  }>;
}
