import type { FastifyInstance } from 'fastify';
import { MessagingService } from '../services/messaging/messaging-service.js';
import { stripeService } from '../services/stripe/stripe-service.js';
import { db, supabase } from '../db/index.js';

export async function webhookRoutes(app: FastifyInstance) {
  const messagingService = new MessagingService();

  /**
   * Stripe webhook handler
   * POST /webhooks/stripe
   */
  app.post('/stripe', {
    config: {
      rawBody: true,
    },
  }, async (req, reply) => {
    const signature = req.headers['stripe-signature'] as string;

    if (!signature) {
      return reply.status(400).send({ error: 'Missing stripe-signature header' });
    }

    let event;
    try {
      event = stripeService.constructWebhookEvent(
        req.rawBody as Buffer,
        signature
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      app.log.error(`Stripe webhook signature verification failed: ${message}`);
      return reply.status(400).send({ error: `Webhook signature verification failed` });
    }

    app.log.info(`Stripe webhook received: ${event.type}`);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const userId = session.client_reference_id;

        if (userId) {
          let subscription = await db.subscriptions.findByUserId(userId);

          if (!subscription) {
            subscription = await db.subscriptions.create({ userId, tier: 'core' });
          }

          await db.subscriptions.update(subscription.id, {
            stripe_customer_id: session.customer as string,
            stripe_subscription_id: session.subscription as string,
            status: 'active',
            tier: 'core',
          });

          app.log.info(`Subscription activated for user ${userId}`);
        }
        break;
      }

      case 'invoice.payment_succeeded': {
        // Use type assertion to access invoice properties
        const invoice = event.data.object as unknown as { subscription?: string | { id: string } };
        const subscriptionId = typeof invoice.subscription === 'string'
          ? invoice.subscription
          : invoice.subscription?.id;

        if (subscriptionId) {
          const stripeSubscription = await stripeService.getSubscription(subscriptionId) as unknown as {
            current_period_end?: number;
          };

          const { data: sub } = await supabase
            .from('subscriptions')
            .select('*')
            .eq('stripe_subscription_id', subscriptionId)
            .single();

          if (sub) {
            const periodEnd = stripeSubscription.current_period_end;
            await db.subscriptions.update(sub.id, {
              status: 'active',
              current_period_end: periodEnd
                ? new Date(periodEnd * 1000).toISOString()
                : null,
            });
            app.log.info(`Payment succeeded for subscription ${subscriptionId}`);
          }
        }
        break;
      }

      case 'invoice.payment_failed': {
        // Use type assertion to access invoice properties
        const invoice = event.data.object as unknown as { subscription?: string | { id: string } };
        const subscriptionId = typeof invoice.subscription === 'string'
          ? invoice.subscription
          : invoice.subscription?.id;

        if (subscriptionId) {
          const { data: sub } = await supabase
            .from('subscriptions')
            .select('*')
            .eq('stripe_subscription_id', subscriptionId)
            .single();

          if (sub) {
            await db.subscriptions.update(sub.id, {
              status: 'past_due',
            });
            app.log.warn(`Payment failed for subscription ${subscriptionId}`);
          }
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const stripeSubscription = event.data.object as unknown as { id: string };
        const subscriptionId = stripeSubscription.id;

        const { data: sub } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('stripe_subscription_id', subscriptionId)
          .single();

        if (sub) {
          await db.subscriptions.update(sub.id, {
            status: 'canceled',
          });
          app.log.info(`Subscription canceled: ${subscriptionId}`);
        }
        break;
      }

      default:
        app.log.info(`Unhandled Stripe event type: ${event.type}`);
    }

    return reply.status(200).send({ received: true });
  });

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
    const payload = req.body as TelegramWebhookPayload;
    await messagingService.handleTelegramMessage(payload);
    return reply.status(200).send('OK');
  });
}

interface TelegramWebhookPayload {
  update_id: number;
  message?: {
    message_id: number;
    from?: { id: number; first_name: string };
    chat: { id: number; type: string };
    text?: string;
  };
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
