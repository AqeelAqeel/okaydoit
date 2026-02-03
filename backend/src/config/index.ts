import 'dotenv/config';

const BRAIN_CONFIGS = {
  gpt4: {
    apiKey: process.env.OPENAI_API_KEY || '',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o',
  },
  claude: {
    apiKey: process.env.ANTHROPIC_API_KEY || '',
    baseUrl: 'https://api.anthropic.com/v1',
    model: 'claude-3-5-sonnet-20241022',
  },
  glm: {
    apiKey: process.env.GLM_API_KEY || '',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4',
  },
};

const defaultBrain = (process.env.DEFAULT_BRAIN || 'gpt4') as keyof typeof BRAIN_CONFIGS;

export const config = {
  // Server
  port: parseInt(process.env.PORT || '3001', 10),
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3001',
  corsOrigins: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],

  // Supabase
  supabase: {
    url: process.env.SUPABASE_URL || '',
    anonKey: process.env.SUPABASE_ANON_KEY || '',
    serviceKey: process.env.SUPABASE_SERVICE_KEY || '',
  },
  databaseUrl: process.env.DATABASE_URL || '',

  // Railway (container spawning)
  railway: {
    apiToken: process.env.RAILWAY_API_TOKEN || '',
    projectId: process.env.RAILWAY_PROJECT_ID || '',
    environmentId: process.env.RAILWAY_ENVIRONMENT_ID || '',
    agentImage: process.env.AGENT_IMAGE || 'okaydoit/agent:latest',
  },

  // Stripe
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    priceId: process.env.STRIPE_PRICE_ID || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  },

  // AI Models
  brains: BRAIN_CONFIGS,
  defaultBrain,

  getBrainConfig(brain: string, userApiKey?: string) {
    const cfg = BRAIN_CONFIGS[brain as keyof typeof BRAIN_CONFIGS] || BRAIN_CONFIGS[defaultBrain];
    return {
      apiKey: userApiKey || cfg.apiKey,
      baseUrl: cfg.baseUrl,
      model: cfg.model,
    };
  },
};

export type Config = typeof config;
