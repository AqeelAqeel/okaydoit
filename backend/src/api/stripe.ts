/**
 * Stripe API routes for checkout and subscription management
 */

import type { FastifyInstance } from 'fastify';
import { stripeService } from '../services/stripe/stripe-service.js';
import { db } from '../db/index.js';
import { config } from '../config/index.js';

export async function stripeRoutes(app: FastifyInstance) {
  /**
   * Create a Stripe Checkout session
   * POST /api/stripe/checkout
   */
  app.post('/checkout', async (req, reply) => {
    const { userId } = req.body as { userId: string };

    if (!userId) {
      return reply.status(400).send({ error: 'userId is required' });
    }

    // Check if user already has an active subscription
    const existingSub = await db.subscriptions.findByUserId(userId);
    if (existingSub && existingSub.status === 'active') {
      return reply.status(400).send({ error: 'User already has an active subscription' });
    }

    const baseUrl = config.apiBaseUrl.replace('/api', '').replace(':3001', ':3002');

    const session = await stripeService.createCheckoutSession({
      userId,
      successUrl: `${baseUrl}/app/onboarding?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${baseUrl}/app/onboarding?checkout=canceled`,
    });

    return reply.send(session);
  });

  /**
   * Verify a checkout session and update subscription
   * POST /api/stripe/verify-session
   */
  app.post('/verify-session', async (req, reply) => {
    const { sessionId, userId } = req.body as { sessionId: string; userId: string };

    if (!sessionId || !userId) {
      return reply.status(400).send({ error: 'sessionId and userId are required' });
    }

    const session = await stripeService.getCheckoutSession(sessionId);

    // Verify the session belongs to this user
    if (session.client_reference_id !== userId) {
      return reply.status(403).send({ error: 'Session does not belong to this user' });
    }

    if (session.payment_status !== 'paid') {
      return reply.status(400).send({ error: 'Payment not completed' });
    }

    // Get or create subscription record
    let subscription = await db.subscriptions.findByUserId(userId);

    if (!subscription) {
      subscription = await db.subscriptions.create({ userId, tier: 'core' });
    }

    // Update with Stripe IDs
    const updatedSub = await db.subscriptions.update(subscription.id, {
      stripe_customer_id: session.customer as string,
      stripe_subscription_id: session.subscription as string,
      status: 'active',
      tier: 'core',
      current_period_end: session.expires_at
        ? new Date(session.expires_at * 1000).toISOString()
        : null,
    });

    return reply.send({
      success: true,
      subscription: {
        tier: updatedSub.tier,
        status: updatedSub.status,
      }
    });
  });

  /**
   * Get subscription status for a user
   * GET /api/stripe/subscription/:userId
   */
  app.get('/subscription/:userId', async (req, reply) => {
    const { userId } = req.params as { userId: string };

    const subscription = await db.subscriptions.findByUserId(userId);

    if (!subscription) {
      return reply.send({
        hasSubscription: false,
        canProvision: false,
      });
    }

    return reply.send({
      hasSubscription: true,
      tier: subscription.tier,
      status: subscription.status,
      canProvision: subscription.status === 'active' || subscription.status === 'trialing',
    });
  });
}
