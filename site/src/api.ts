const API_BASE = '/api';

export interface Agent {
  id: string;
  userId: string;
  tier: string;
  status: 'provisioning' | 'starting' | 'active' | 'paused' | 'terminated' | 'error';
  gatewayUrl?: string;
  channels: {
    whatsapp?: { connected: boolean; phoneNumber?: string };
    telegram?: { connected: boolean };
  };
  createdAt: string;
  lastActiveAt: string;
  error?: string;
  whatsappConnected?: boolean;
}

export interface QRCodeEvent {
  type: 'qr' | 'connected' | 'error' | 'timeout';
  data?: string;
  timestamp: number;
}

export interface WorkspaceFiles {
  [filename: string]: string;
}

export const api = {
  // Agent lifecycle
  async createAgent(
    userId: string,
    options?: { brain?: string; apiKey?: string }
  ): Promise<Agent> {
    const res = await fetch(`${API_BASE}/agents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, ...options }),
    });
    return res.json();
  },

  async getAgent(agentId: string): Promise<Agent> {
    const res = await fetch(`${API_BASE}/agents/${agentId}`);
    return res.json();
  },

  async getAgentByUser(userId: string): Promise<Agent | null> {
    const res = await fetch(`${API_BASE}/agents/user/${userId}`);
    if (res.status === 404) return null;
    return res.json();
  },

  async pauseAgent(agentId: string): Promise<Agent> {
    const res = await fetch(`${API_BASE}/agents/${agentId}/pause`, { method: 'POST' });
    return res.json();
  },

  async resumeAgent(agentId: string): Promise<Agent> {
    const res = await fetch(`${API_BASE}/agents/${agentId}/resume`, { method: 'POST' });
    return res.json();
  },

  async deleteAgent(agentId: string): Promise<void> {
    await fetch(`${API_BASE}/agents/${agentId}`, { method: 'DELETE' });
  },

  // Channel management
  async getChannels(agentId: string): Promise<Record<string, unknown>> {
    const res = await fetch(`${API_BASE}/agents/${agentId}/channels`);
    return res.json();
  },

  async getWhatsAppStatus(agentId: string): Promise<{ connected: boolean; phoneNumber?: string }> {
    const res = await fetch(`${API_BASE}/agents/${agentId}/channels/whatsapp/status`);
    return res.json();
  },

  // WhatsApp QR code - returns EventSource for streaming
  subscribeToWhatsAppQR(agentId: string, onEvent: (event: QRCodeEvent) => void): () => void {
    const eventSource = new EventSource(`${API_BASE}/agents/${agentId}/channels/whatsapp/qr`);

    eventSource.onmessage = (e) => {
      const event = JSON.parse(e.data) as QRCodeEvent;
      onEvent(event);

      if (event.type === 'connected' || event.type === 'error' || event.type === 'timeout') {
        eventSource.close();
      }
    };

    eventSource.onerror = () => {
      onEvent({ type: 'error', data: 'Connection lost', timestamp: Date.now() });
      eventSource.close();
    };

    return () => eventSource.close();
  },

  // Poll-based QR (fallback)
  async pollWhatsAppQR(agentId: string): Promise<{ qr?: string; connected: boolean; error?: string }> {
    const res = await fetch(`${API_BASE}/agents/${agentId}/channels/whatsapp/qr/poll`);
    return res.json();
  },

  // Chat
  async sendMessage(agentId: string, message: string): Promise<{ response: string }> {
    const res = await fetch(`${API_BASE}/agents/${agentId}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    });
    return res.json();
  },

  // Workspace
  async getWorkspace(agentId: string): Promise<WorkspaceFiles> {
    const res = await fetch(`${API_BASE}/agents/${agentId}/workspace`);
    return res.json();
  },

  async updateWorkspaceFile(agentId: string, filename: string, content: string): Promise<void> {
    await fetch(`${API_BASE}/agents/${agentId}/workspace/${filename}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    });
  },

  // GPU provisioning info
  async getGpuOffers(tier?: string): Promise<unknown[]> {
    const url = tier
      ? `${API_BASE}/provisioning/offers?tier=${tier}`
      : `${API_BASE}/provisioning/offers`;
    const res = await fetch(url);
    return res.json();
  },

  // Stripe payments
  async createCheckoutSession(userId: string): Promise<{ sessionId: string; url: string }> {
    const res = await fetch(`${API_BASE}/stripe/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to create checkout session');
    }
    return res.json();
  },

  async verifyCheckoutSession(sessionId: string, userId: string): Promise<{ success: boolean; subscription: { tier: string; status: string } }> {
    const res = await fetch(`${API_BASE}/stripe/verify-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, userId }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to verify checkout session');
    }
    return res.json();
  },

  async getSubscriptionStatus(userId: string): Promise<{ hasSubscription: boolean; tier?: string; status?: string; canProvision: boolean }> {
    const res = await fetch(`${API_BASE}/stripe/subscription/${userId}`);
    return res.json();
  },
};
