import { config } from '../../config/index.js';
import { AgentService } from '../agent/agent-service.js';
import { MessagingService } from '../messaging/messaging-service.js';

export interface UserOnboarding {
  userId: string;
  status: 'started' | 'integrations_pending' | 'ready' | 'completed';
  integrations: {
    whatsapp?: { phoneNumber: string; verified: boolean };
    google?: { email: string; scopes: string[]; connected: boolean };
    telegram?: { chatId: string; connected: boolean };
  };
  agentId?: string;
  createdAt: Date;
}

// In production, this would be a database
const userOnboarding = new Map<string, UserOnboarding>();

export class OnboardingService {
  private agentService = new AgentService();
  private messagingService = new MessagingService();

  async getStatus(userId: string): Promise<UserOnboarding> {
    let onboarding = userOnboarding.get(userId);

    if (!onboarding) {
      onboarding = {
        userId,
        status: 'started',
        integrations: {},
        createdAt: new Date(),
      };
      userOnboarding.set(userId, onboarding);
    }

    return onboarding;
  }

  async initiateGoogleAuth(userId: string, scopes: string[]): Promise<string> {
    const { clientId } = config.integrations.google;

    const state = Buffer.from(JSON.stringify({ userId, scopes })).toString('base64');

    const scopeString = scopes.map(s => {
      switch (s) {
        case 'calendar': return 'https://www.googleapis.com/auth/calendar';
        case 'email': return 'https://www.googleapis.com/auth/gmail.modify';
        case 'contacts': return 'https://www.googleapis.com/auth/contacts.readonly';
        default: return s;
      }
    }).join(' ');

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: `${process.env.API_BASE_URL}/api/onboarding/integrations/google/callback`,
      response_type: 'code',
      scope: scopeString,
      access_type: 'offline',
      prompt: 'consent',
      state,
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
  }

  async handleGoogleCallback(code: string, state: string): Promise<void> {
    const { userId, scopes } = JSON.parse(Buffer.from(state, 'base64').toString());
    const { clientId, clientSecret } = config.integrations.google;

    // Exchange code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${process.env.API_BASE_URL}/api/onboarding/integrations/google/callback`,
        grant_type: 'authorization_code',
      }),
    });

    const tokens = await tokenResponse.json() as {
      access_token: string;
      refresh_token: string;
    };

    // Get user email
    const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const userInfo = await userInfoResponse.json() as { email: string };

    // Update onboarding
    const onboarding = await this.getStatus(userId);
    onboarding.integrations.google = {
      email: userInfo.email,
      scopes,
      connected: true,
    };

    // Store tokens securely (in production, use proper secrets management)
    // For now, we'll inject these into the agent when it's created
    this.updateOnboardingStatus(onboarding);
  }

  async connectWhatsApp(userId: string, phoneNumber: string): Promise<UserOnboarding> {
    const onboarding = await this.getStatus(userId);

    // Clean phone number format
    const cleanNumber = phoneNumber.replace(/\D/g, '');

    onboarding.integrations.whatsapp = {
      phoneNumber: cleanNumber,
      verified: false,
    };

    this.updateOnboardingStatus(onboarding);
    return onboarding;
  }

  async verifyWhatsApp(userId: string): Promise<{ success: boolean; message: string }> {
    const onboarding = await this.getStatus(userId);

    if (!onboarding.integrations.whatsapp?.phoneNumber) {
      return { success: false, message: 'No phone number configured' };
    }

    try {
      // Send verification message
      await this.messagingService.sendWhatsAppMessage(
        onboarding.integrations.whatsapp.phoneNumber,
        "Your OkayDoIt agent is connected! Reply to this message to start chatting with your AI assistant."
      );

      onboarding.integrations.whatsapp.verified = true;
      this.updateOnboardingStatus(onboarding);

      return { success: true, message: 'Verification message sent' };
    } catch (err) {
      return { success: false, message: `Failed to send: ${err}` };
    }
  }

  async listIntegrations(userId: string): Promise<UserOnboarding['integrations']> {
    const onboarding = await this.getStatus(userId);
    return onboarding.integrations;
  }

  async completeOnboarding(userId: string): Promise<UserOnboarding> {
    const onboarding = await this.getStatus(userId);

    // Check minimum requirements
    const hasMessaging = onboarding.integrations.whatsapp?.verified ||
                         onboarding.integrations.telegram?.connected;

    if (!hasMessaging) {
      throw new Error('At least one messaging integration must be configured');
    }

    // Create the agent
    const agent = await this.agentService.create(userId, 'core');
    onboarding.agentId = agent.id;
    onboarding.status = 'completed';

    return onboarding;
  }

  private updateOnboardingStatus(onboarding: UserOnboarding): void {
    const hasAnyIntegration = Object.values(onboarding.integrations).some(
      i => i && (('verified' in i && i.verified) || ('connected' in i && i.connected))
    );

    if (onboarding.agentId) {
      onboarding.status = 'completed';
    } else if (hasAnyIntegration) {
      onboarding.status = 'ready';
    } else if (Object.keys(onboarding.integrations).length > 0) {
      onboarding.status = 'integrations_pending';
    }
  }
}
