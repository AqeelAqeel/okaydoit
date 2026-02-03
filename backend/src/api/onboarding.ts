import type { FastifyInstance } from 'fastify';
import { OnboardingService } from '../services/onboarding/onboarding-service.js';

export async function onboardingRoutes(app: FastifyInstance) {
  const onboardingService = new OnboardingService();

  // Get onboarding status for user
  app.get<{ Params: { userId: string } }>('/:userId/status', async (req) => {
    return onboardingService.getStatus(req.params.userId);
  });

  // Initiate Google OAuth (calendar, email)
  app.get('/integrations/google/auth', async (req, reply) => {
    const { userId, scopes } = req.query as { userId: string; scopes: string };
    const authUrl = await onboardingService.initiateGoogleAuth(userId, scopes.split(','));
    return reply.redirect(authUrl);
  });

  // Google OAuth callback
  app.get('/integrations/google/callback', async (req, reply) => {
    const { code, state } = req.query as { code: string; state: string };
    await onboardingService.handleGoogleCallback(code, state);
    return reply.redirect('/onboarding/success?integration=google');
  });

  // Connect WhatsApp (store user's phone mapping)
  app.post<{
    Params: { userId: string };
    Body: { phoneNumber: string }
  }>('/:userId/integrations/whatsapp', async (req) => {
    const { userId } = req.params;
    const { phoneNumber } = req.body;
    return onboardingService.connectWhatsApp(userId, phoneNumber);
  });

  // Verify WhatsApp connection with test message
  app.post<{ Params: { userId: string } }>('/:userId/integrations/whatsapp/verify', async (req) => {
    return onboardingService.verifyWhatsApp(req.params.userId);
  });

  // List all configured integrations for user
  app.get<{ Params: { userId: string } }>('/:userId/integrations', async (req) => {
    return onboardingService.listIntegrations(req.params.userId);
  });

  // Complete onboarding - provision agent
  app.post<{ Params: { userId: string } }>('/:userId/complete', async (req) => {
    return onboardingService.completeOnboarding(req.params.userId);
  });
}
