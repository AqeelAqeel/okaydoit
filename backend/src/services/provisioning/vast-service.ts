import { config } from '../../config/index.js';

export interface GpuOffer {
  id: number;
  gpu_name: string;
  num_gpus: number;
  gpu_ram: number;
  cpu_cores: number;
  ram: number;
  disk_space: number;
  dph_total: number; // dollars per hour
  inet_up: number;
  inet_down: number;
  reliability: number;
  geolocation: string;
}

export interface Instance {
  id: number;
  status: 'running' | 'loading' | 'stopped' | 'exited';
  ssh_host: string;
  ssh_port: number;
  actual_status: string;
  cur_state: string;
  public_ipaddr?: string;
  direct_port_start?: number;
}

// GPU tier mappings
const TIER_GPU_FILTERS: Record<string, string[]> = {
  trial: ['RTX 3060', 'RTX 3070'],
  core: ['RTX 3090', 'RTX 4080'],
  pro: ['RTX 4090', 'A100', 'H100'],
};

export class VastService {
  private baseUrl = config.vast.baseUrl;
  private apiKey = config.vast.apiKey;

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`VAST API error: ${response.status} - ${error}`);
    }

    return response.json() as Promise<T>;
  }

  async listOffers(tier?: string): Promise<GpuOffer[]> {
    // Query VAST for available offers
    const offers = await this.request<{ offers: GpuOffer[] }>('/bundles');

    let filtered = offers.offers;

    // Filter by tier if specified
    if (tier && TIER_GPU_FILTERS[tier]) {
      const allowedGpus = TIER_GPU_FILTERS[tier];
      filtered = filtered.filter(offer =>
        allowedGpus.some(gpu => offer.gpu_name.includes(gpu))
      );
    }

    // Sort by price
    return filtered.sort((a, b) => a.dph_total - b.dph_total);
  }

  async provisionInstance(
    offerId: number,
    imageTag: string,
    envVars: Record<string, string>,
    onStartScript: string
  ): Promise<Instance> {
    const payload = {
      client_id: 'me',
      image: imageTag,
      env: envVars,
      onstart: onStartScript,
      disk: 40, // GB
      runtype: 'ssh', // or 'jupyter'
    };

    const result = await this.request<{ new_contract: number }>(
      `/asks/${offerId}/`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );

    // Wait briefly then get instance details
    await new Promise(r => setTimeout(r, 2000));
    return this.getInstanceStatus(result.new_contract.toString());
  }

  async getInstanceStatus(instanceId: string): Promise<Instance> {
    const instances = await this.request<{ instances: Instance[] }>('/instances');
    const instance = instances.instances.find(i => i.id.toString() === instanceId);

    if (!instance) {
      throw new Error(`Instance ${instanceId} not found`);
    }

    return instance;
  }

  async checkHealth(instanceId: string): Promise<{ healthy: boolean; details: unknown }> {
    const instance = await this.getInstanceStatus(instanceId);

    if (instance.status !== 'running') {
      return { healthy: false, details: { status: instance.status } };
    }

    // Try to hit the agent health endpoint
    if (instance.public_ipaddr && instance.direct_port_start) {
      try {
        const healthUrl = `http://${instance.public_ipaddr}:${instance.direct_port_start}/health`;
        const response = await fetch(healthUrl, { signal: AbortSignal.timeout(5000) });
        const data = await response.json();
        return { healthy: response.ok, details: data };
      } catch {
        return { healthy: false, details: { error: 'Health check failed' } };
      }
    }

    return { healthy: false, details: { error: 'No public IP yet' } };
  }

  async stopInstance(instanceId: string): Promise<void> {
    await this.request(`/instances/${instanceId}/`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: 'stopped' }),
    });
  }

  async startInstance(instanceId: string): Promise<void> {
    await this.request(`/instances/${instanceId}/`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: 'running' }),
    });
  }

  async destroyInstance(instanceId: string): Promise<void> {
    await this.request(`/instances/${instanceId}/`, {
      method: 'DELETE',
    });
  }
}
