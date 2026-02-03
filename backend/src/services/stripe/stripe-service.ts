/**
 * Stripe service for payment processing
 */

import Stripe from 'stripe';
import { config } from '../../config/index.js';

const stripe = new Stripe(config.stripe.secretKey);

export interface CheckoutSessionParams {
  userId: string;
  tier?: 'core' | 'pro';
  successUrl: string;
  cancelUrl: string;
}

export const stripeService = {
  /**
   * Create a Stripe Checkout session for subscription
   */
  async createCheckoutSession(params: CheckoutSessionParams): Promise<{ sessionId: string; url: string }> {
    const { userId, successUrl, cancelUrl } = params;

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: config.stripe.priceId,
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      client_reference_id: userId,
      metadata: {
        userId,
      },
    });

    return {
      sessionId: session.id,
      url: session.url!,
    };
  },

  /**
   * Retrieve a checkout session by ID
   */
  async getCheckoutSession(sessionId: string): Promise<Stripe.Checkout.Session> {
    return stripe.checkout.sessions.retrieve(sessionId);
  },

  /**
   * Retrieve a subscription by ID
   */
  async getSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    return stripe.subscriptions.retrieve(subscriptionId);
  },

  /**
   * Cancel a subscription
   */
  async cancelSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    return stripe.subscriptions.cancel(subscriptionId);
  },

  /**
   * Construct and verify a webhook event
   */
  constructWebhookEvent(payload: string | Buffer, signature: string): Stripe.Event {
    return stripe.webhooks.constructEvent(
      payload,
      signature,
      config.stripe.webhookSecret
    );
  },

  /**
   * Get the Stripe client for advanced operations
   */
  getClient(): Stripe {
    return stripe;
  },
};
