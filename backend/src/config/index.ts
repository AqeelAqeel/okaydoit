import dotenv from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

// Load .env from project root (2 levels up from backend/src/config)
const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../../../.env') });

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
const defaultBrainConfig = BRAIN_CONFIGS[defaultBrain];

export const config = {
  // Server
  port: parseInt(process.env.PORT || '3001', 10),
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3001',
  corsOrigins: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000', 'http://localhost:3002'],
  logLevel: process.env.LOG_LEVEL || 'info',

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

  // VAST.ai (GPU instances - alternative to Railway)
  vast: {
    apiKey: process.env.VAST_API_KEY || '',
    baseUrl: 'https://console.vast.ai/api/v0',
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

  // Default model config (for services that need flat access)
  modelApiKey: defaultBrainConfig.apiKey,
  modelBaseUrl: defaultBrainConfig.baseUrl,
  modelName: defaultBrainConfig.model,

  // Integrations
  integrations: {
    whatsapp: {
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
      accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
    },
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    },
    telegram: {
      botToken: process.env.TELEGRAM_BOT_TOKEN || '',
    },
  },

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
