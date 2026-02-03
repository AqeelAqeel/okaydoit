/**
 * Instance Control Service
 * Manages communication with running VAST instances
 * Executes commands, streams output, manages channels
 */

import { config } from '../../config/index.js';

export interface InstanceConnection {
  instanceId: string;
  host: string;
  port: number;
  gatewayPort: number;
}

export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface QRCodeEvent {
  type: 'qr' | 'connected' | 'error' | 'timeout';
  data?: string; // Base64 QR code image or error message
  timestamp: number;
}

export class InstanceControl {
  private connections = new Map<string, InstanceConnection>();

  /**
   * Register a running instance for control
   */
  register(instanceId: string, host: string, port: number): void {
    this.connections.set(instanceId, {
      instanceId,
      host,
      port,
      gatewayPort: 18789,
    });
  }

  /**
   * Get connection info for an instance
   */
  getConnection(instanceId: string): InstanceConnection | null {
    return this.connections.get(instanceId) || null;
  }

  /**
   * Get the OpenClaw gateway URL for an instance
   */
  getGatewayUrl(instanceId: string): string | null {
    const conn = this.connections.get(instanceId);
    if (!conn) return null;
    return `http://${conn.host}:${conn.gatewayPort}`;
  }

  /**
   * Check if the OpenClaw gateway is healthy
   */
  async checkGatewayHealth(instanceId: string): Promise<{ healthy: boolean; details?: unknown }> {
    const url = this.getGatewayUrl(instanceId);
    if (!url) {
      return { healthy: false, details: { error: 'Instance not registered' } };
    }

    try {
      const response = await fetch(`${url}/health`, {
        signal: AbortSignal.timeout(5000),
      });
      const data = await response.json();
      return { healthy: response.ok, details: data };
    } catch (error) {
      return { healthy: false, details: { error: String(error) } };
    }
  }

  /**
   * Get channel status from OpenClaw gateway
   */
  async getChannelStatus(instanceId: string): Promise<Record<string, unknown>> {
    const url = this.getGatewayUrl(instanceId);
    if (!url) {
      throw new Error('Instance not registered');
    }

    const response = await fetch(`${url}/api/channels/status`);
    if (!response.ok) {
      throw new Error(`Failed to get channel status: ${response.status}`);
    }

    return response.json() as Promise<Record<string, unknown>>;
  }

  /**
   * Initiate WhatsApp QR code login flow
   * Returns an async generator that yields QR code events
   */
  async *initiateWhatsAppLogin(instanceId: string): AsyncGenerator<QRCodeEvent> {
    const url = this.getGatewayUrl(instanceId);
    if (!url) {
      yield { type: 'error', data: 'Instance not registered', timestamp: Date.now() };
      return;
    }

    try {
      // Call OpenClaw's WhatsApp login endpoint
      // This triggers the QR code generation
      const response = await fetch(`${url}/api/channels/whatsapp/login`, {
        method: 'POST',
      });

      if (!response.ok) {
        yield { type: 'error', data: `Login request failed: ${response.status}`, timestamp: Date.now() };
        return;
      }

      // Stream QR code updates via SSE or WebSocket
      const eventSource = new EventSource(`${url}/api/channels/whatsapp/login/stream`);

      const events: QRCodeEvent[] = [];
      let done = false;

      eventSource.onmessage = (event) => {
        const data = JSON.parse(event.data);
        events.push({
          type: data.type,
          data: data.qr || data.message,
          timestamp: Date.now(),
        });

        if (data.type === 'connected' || data.type === 'error') {
          done = true;
          eventSource.close();
        }
      };

      eventSource.onerror = () => {
        events.push({ type: 'error', data: 'Connection lost', timestamp: Date.now() });
        done = true;
        eventSource.close();
      };

      // Yield events as they come in
      const startTime = Date.now();
      const timeout = 120000; // 2 minutes

      while (!done && Date.now() - startTime < timeout) {
        if (events.length > 0) {
          yield events.shift()!;
        }
        await new Promise(r => setTimeout(r, 100));
      }

      if (!done) {
        yield { type: 'timeout', timestamp: Date.now() };
      }

    } catch (error) {
      yield { type: 'error', data: String(error), timestamp: Date.now() };
    }
  }

  /**
   * Alternative: Poll-based QR code retrieval
   * For environments where SSE isn't available
   */
  async getWhatsAppQR(instanceId: string): Promise<{ qr?: string; connected: boolean; error?: string }> {
    const url = this.getGatewayUrl(instanceId);
    if (!url) {
      return { connected: false, error: 'Instance not registered' };
    }

    try {
      const response = await fetch(`${url}/api/channels/whatsapp/qr`);
      if (!response.ok) {
        return { connected: false, error: `Request failed: ${response.status}` };
      }

      const data = await response.json() as { qr?: string; connected?: boolean };
      return {
        qr: data.qr,
        connected: data.connected || false,
      };
    } catch (error) {
      return { connected: false, error: String(error) };
    }
  }

  /**
   * Send a message to the agent (for web-based chat fallback)
   */
  async sendMessage(instanceId: string, message: string, channel = 'web'): Promise<string> {
    const url = this.getGatewayUrl(instanceId);
    if (!url) {
      throw new Error('Instance not registered');
    }

    const response = await fetch(`${url}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, channel }),
    });

    if (!response.ok) {
      throw new Error(`Chat request failed: ${response.status}`);
    }

    const data = await response.json() as { response: string };
    return data.response;
  }

  /**
   * Get agent workspace files (memory, goals)
   */
  async getWorkspace(instanceId: string): Promise<Record<string, string>> {
    const url = this.getGatewayUrl(instanceId);
    if (!url) {
      throw new Error('Instance not registered');
    }

    const response = await fetch(`${url}/api/workspace`);
    if (!response.ok) {
      throw new Error(`Workspace request failed: ${response.status}`);
    }

    return response.json() as Promise<Record<string, string>>;
  }

  /**
   * Update a workspace file
   */
  async updateWorkspaceFile(instanceId: string, filename: string, content: string): Promise<void> {
    const url = this.getGatewayUrl(instanceId);
    if (!url) {
      throw new Error('Instance not registered');
    }

    const response = await fetch(`${url}/api/workspace/${filename}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'text/plain' },
      body: content,
    });

    if (!response.ok) {
      throw new Error(`Workspace update failed: ${response.status}`);
    }
  }
}

// Singleton instance
export const instanceControl = new InstanceControl();
