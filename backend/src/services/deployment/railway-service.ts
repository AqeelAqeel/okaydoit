/**
 * Railway Deployment Service
 * Spawns per-user OpenClaw containers on Railway
 *
 * Railway API: https://docs.railway.app/reference/public-api
 */

import { config } from '../../config/index.js';

export interface RailwayService {
  id: string;
  name: string;
  status: string;
  domains: Array<{ domain: string }>;
}

export class RailwayDeployment {
  private apiUrl = 'https://backboard.railway.app/graphql/v2';
  private token = config.railway.apiToken;
  private projectId = config.railway.projectId;
  private environmentId = config.railway.environmentId;

  /**
   * Create a new service (container) for a user's agent
   */
  async createAgentService(agentId: string, userId: string): Promise<RailwayService> {
    const serviceName = `agent-${agentId.slice(0, 8)}`;

    // Create service
    const createResult = await this.graphql(`
      mutation($projectId: String!, $environmentId: String!) {
        serviceCreate(input: {
          projectId: $projectId
          name: "${serviceName}"
        }) {
          id
          name
        }
      }
    `, { projectId: this.projectId, environmentId: this.environmentId });

    const serviceId = (createResult.serviceCreate as { id: string }).id;

    // Deploy from Docker image
    await this.graphql(`
      mutation($serviceId: String!, $environmentId: String!) {
        serviceInstanceDeploy(
          serviceId: $serviceId
          environmentId: $environmentId
          input: {
            source: {
              image: "okaydoit/agent:latest"
            }
          }
        ) {
          id
        }
      }
    `, { serviceId, environmentId: this.environmentId });

    // Set environment variables using default brain config
    const brainConfig = config.getBrainConfig(config.defaultBrain);
    await this.setServiceVariables(serviceId, {
      AGENT_ID: agentId,
      AGENT_USER_ID: userId,
      MODEL_API_KEY: brainConfig.apiKey,
      MODEL_BASE_URL: brainConfig.baseUrl,
      MODEL_NAME: brainConfig.model,
      PORT: '18789',
    });

    // Create public domain
    const domain = await this.createDomain(serviceId);

    return {
      id: serviceId,
      name: serviceName,
      status: 'deploying',
      domains: [{ domain }],
    };
  }

  /**
   * Set environment variables for a service
   */
  async setServiceVariables(serviceId: string, variables: Record<string, string>): Promise<void> {
    for (const [name, value] of Object.entries(variables)) {
      await this.graphql(`
        mutation($serviceId: String!, $environmentId: String!) {
          variableUpsert(input: {
            serviceId: $serviceId
            environmentId: $environmentId
            name: "${name}"
            value: "${value}"
          }) {
            id
          }
        }
      `, { serviceId, environmentId: this.environmentId });
    }
  }

  /**
   * Create a public domain for the service
   */
  async createDomain(serviceId: string): Promise<string> {
    const result = await this.graphql(`
      mutation($serviceId: String!, $environmentId: String!) {
        serviceDomainCreate(input: {
          serviceId: $serviceId
          environmentId: $environmentId
        }) {
          domain
        }
      }
    `, { serviceId, environmentId: this.environmentId });

    return (result.serviceDomainCreate as { domain: string }).domain;
  }

  /**
   * Get service status
   */
  async getServiceStatus(serviceId: string): Promise<{ status: string; url?: string }> {
    const result = await this.graphql(`
      query($serviceId: String!, $environmentId: String!) {
        service(id: $serviceId) {
          id
          name
          serviceInstances(environmentId: $environmentId) {
            edges {
              node {
                status
                domains {
                  domain
                }
              }
            }
          }
        }
      }
    `, { serviceId, environmentId: this.environmentId });

    const service = result.service as {
      serviceInstances?: {
        edges?: Array<{
          node?: { status?: string; domains?: Array<{ domain?: string }> }
        }>
      }
    } | undefined;
    const instance = service?.serviceInstances?.edges?.[0]?.node;
    const domain = instance?.domains?.[0]?.domain;

    return {
      status: instance?.status || 'unknown',
      url: domain ? `https://${domain}` : undefined,
    };
  }

  /**
   * Delete a service
   */
  async deleteService(serviceId: string): Promise<void> {
    await this.graphql(`
      mutation($serviceId: String!) {
        serviceDelete(id: $serviceId)
      }
    `, { serviceId });
  }

  /**
   * Restart a service (to refresh WhatsApp connection etc.)
   */
  async restartService(serviceId: string): Promise<void> {
    await this.graphql(`
      mutation($serviceId: String!, $environmentId: String!) {
        serviceInstanceRedeploy(
          serviceId: $serviceId
          environmentId: $environmentId
        ) {
          id
        }
      }
    `, { serviceId, environmentId: this.environmentId });
  }

  private async graphql(query: string, variables: Record<string, string>): Promise<Record<string, unknown>> {
    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.token}`,
      },
      body: JSON.stringify({ query, variables }),
    });

    const json = await response.json() as { data?: Record<string, unknown>; errors?: unknown[] };

    if (json.errors) {
      throw new Error(`Railway API error: ${JSON.stringify(json.errors)}`);
    }

    return json.data || {};
  }
}

export const railwayDeployment = new RailwayDeployment();
