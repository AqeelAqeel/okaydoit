/**
 * Agent Service
 * Manages the full lifecycle of user agents
 */

import { db, type Agent } from '../../db/index.js';
import { railwayDeployment } from '../deployment/railway-service.js';
import { instanceControl } from '../instance/instance-control.js';

export class AgentService {

  /**
   * Create a new agent for a user
   * This spawns a new container running OpenClaw
   */
  async create(userId: string): Promise<Agent> {
    // Check if user already has an agent
    const existing = await db.agents.findByUserId(userId);
    if (existing && existing.status !== 'terminated') {
      return existing;
    }

    // Create agent record
    const agent = await db.agents.create({ userId, provider: 'railway' });

    // Start provisioning in background
    this.provision(agent).catch(err => {
      console.error(`[AgentService] Provision failed for ${agent.id}:`, err);
      db.agents.update(agent.id, {
        status: 'error',
        lastError: String(err),
      });
    });

    return agent;
  }

  /**
   * Provision the actual infrastructure for an agent
   */
  private async provision(agent: Agent): Promise<void> {
    console.log(`[AgentService] Provisioning agent ${agent.id}`);

    try {
      // Create Railway service
      const service = await railwayDeployment.createAgentService(
        agent.id,
        agent.user_id
      );

      // Update agent with service ID
      await db.agents.update(agent.id, {
        status: 'starting',
        providerServiceId: service.id,
      });

      // Poll for deployment to complete
      let attempts = 0;
      const maxAttempts = 60; // 5 minutes

      while (attempts < maxAttempts) {
        const status = await railwayDeployment.getServiceStatus(service.id);

        if (status.status === 'SUCCESS' && status.url) {
          // Register with instance control
          instanceControl.register(agent.id, new URL(status.url).hostname, 443);

          // Wait for OpenClaw gateway to be ready
          const healthy = await this.waitForHealth(agent.id, status.url);

          if (healthy) {
            await db.agents.update(agent.id, {
              status: 'active',
              gatewayUrl: status.url,
            });
            console.log(`[AgentService] Agent ${agent.id} is active at ${status.url}`);
            return;
          }
        }

        await new Promise(r => setTimeout(r, 5000));
        attempts++;
      }

      throw new Error('Deployment timed out');

    } catch (err) {
      await db.agents.update(agent.id, {
        status: 'error',
        lastError: String(err),
      });
      throw err;
    }
  }

  /**
   * Wait for OpenClaw gateway to be healthy
   */
  private async waitForHealth(agentId: string, gatewayUrl: string): Promise<boolean> {
    for (let i = 0; i < 30; i++) {
      try {
        const response = await fetch(`${gatewayUrl}/health`, {
          signal: AbortSignal.timeout(5000),
        });
        if (response.ok) {
          return true;
        }
      } catch {
        // Keep trying
      }
      await new Promise(r => setTimeout(r, 2000));
    }
    return false;
  }

  /**
   * Get agent by ID
   */
  async getById(agentId: string): Promise<Agent | null> {
    return db.agents.findById(agentId);
  }

  /**
   * Get agent by user ID
   */
  async getByUserId(userId: string): Promise<Agent | null> {
    return db.agents.findByUserId(userId);
  }

  /**
   * Get agent status with live channel info
   */
  async getStatus(agentId: string): Promise<Agent | null> {
    const agent = await db.agents.findById(agentId);
    if (!agent) return null;

    // If active, refresh channel status
    if (agent.status === 'active' && agent.gateway_url) {
      try {
        const channels = await this.fetchChannelStatus(agent.gateway_url);
        if (channels.whatsapp !== undefined) {
          await db.agents.update(agentId, {
            whatsappConnected: channels.whatsapp.connected,
            whatsappPhone: channels.whatsapp.phone,
          });
          agent.whatsapp_connected = channels.whatsapp.connected;
          agent.whatsapp_phone = channels.whatsapp.phone;
        }
      } catch {
        // Ignore - return cached data
      }
    }

    return agent;
  }

  /**
   * Fetch channel status from OpenClaw gateway
   */
  private async fetchChannelStatus(gatewayUrl: string): Promise<{
    whatsapp?: { connected: boolean; phone?: string };
    telegram?: { connected: boolean };
  }> {
    const response = await fetch(`${gatewayUrl}/api/channels/status`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return {};
    return response.json();
  }

  /**
   * Pause an agent (stop the container but keep data)
   */
  async pause(agentId: string): Promise<Agent | null> {
    const agent = await db.agents.findById(agentId);
    if (!agent || !agent.provider_service_id) return null;

    // For Railway, we'd need to scale to 0 or similar
    // For now, mark as paused
    return db.agents.update(agentId, { status: 'paused' });
  }

  /**
   * Resume a paused agent
   */
  async resume(agentId: string): Promise<Agent | null> {
    const agent = await db.agents.findById(agentId);
    if (!agent || !agent.provider_service_id) return null;

    if (agent.status !== 'paused') return agent;

    // Restart the service
    await railwayDeployment.restartService(agent.provider_service_id);

    return db.agents.update(agentId, { status: 'starting' });
  }

  /**
   * Terminate an agent permanently
   */
  async terminate(agentId: string): Promise<void> {
    const agent = await db.agents.findById(agentId);
    if (!agent) return;

    if (agent.provider_service_id) {
      await railwayDeployment.deleteService(agent.provider_service_id);
    }

    await db.agents.update(agentId, { status: 'terminated' });
  }

  /**
   * Record that the agent was active
   */
  async recordActivity(agentId: string): Promise<void> {
    await db.agents.updateLastActive(agentId);
  }
}

export const agentService = new AgentService();
