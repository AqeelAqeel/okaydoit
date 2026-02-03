# OkayDoIt Production Setup Guide

This guide walks you through deploying OkayDoIt from zero to running.

---

## Architecture Overview

```
[User's Phone] ← WhatsApp/Telegram
       ↓
[Compute Instance (Railway/VAST)]
├── OpenClaw Gateway (port 18789)
├── AI Model connection (OpenAI API)
└── WhatsApp session (Baileys)
       ↑
[OkayDoIt Backend] ← manages instances
       ↑
[Web Frontend] ← user dashboard
       ↑
[Supabase] ← database + auth
```

---

## Step 1: Supabase Setup

### 1.1 Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note your:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **Anon Key**: `eyJhbGciOi...` (public, safe for frontend)
   - **Service Role Key**: `eyJhbGciOi...` (secret, backend only)

### 1.2 Run Database Schema

Go to **SQL Editor** in Supabase Dashboard and run the contents of:

```
backend/src/db/schema.sql
```

This creates:
- `subscriptions` table (user billing)
- `agents` table (user agents)
- `usage` table (usage tracking)
- Row Level Security policies
- Indexes

### 1.3 Enable Authentication

In Supabase Dashboard → Authentication → Providers:

1. **Email**: Enable (for development)
2. **Google** (recommended for production):
   - Create OAuth credentials at [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
   - Add your domain to authorized origins
   - Set redirect URI to `https://xxxxx.supabase.co/auth/v1/callback`
3. **GitHub** (optional):
   - Create OAuth app at [GitHub Developer Settings](https://github.com/settings/developers)

---

## Step 2: Backend Environment

### 2.1 Create Environment File

```bash
cp backend/.env.example backend/.env
```

### 2.2 Fill in Values

```bash
# Server
PORT=3001
API_BASE_URL=http://localhost:3001    # or your production URL
CORS_ORIGINS=http://localhost:3002    # frontend URL(s), comma-separated

# Supabase (from Step 1)
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_KEY=eyJhbGciOi...

# AI Model (at least one required)
OPENAI_API_KEY=sk-...                 # Your OpenAI API key
DEFAULT_BRAIN=gpt4                     # gpt4, claude, or glm

# Railway (for container deployment) - see Step 3
RAILWAY_API_TOKEN=
RAILWAY_PROJECT_ID=
RAILWAY_ENVIRONMENT_ID=

# Optional: VAST.ai (alternative to Railway for GPU)
VAST_API_KEY=

# Optional: Stripe (for payments)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PRICE_ID=price_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

---

## Step 3: Compute Provider Setup

You need ONE of these to run agent containers:

### Option A: Railway (Recommended for starting)

Railway is simpler and cheaper for low volume.

1. Create account at [railway.app](https://railway.app)
2. Create a new project
3. Go to Settings → Tokens → Create token
4. Get your project ID and environment ID from the URL:
   `railway.app/project/PROJECT_ID/environment/ENVIRONMENT_ID`

```bash
RAILWAY_API_TOKEN=your-token
RAILWAY_PROJECT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
RAILWAY_ENVIRONMENT_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

**Cost**: ~$5-10/month per active agent

### Option B: VAST.ai (For GPU workloads)

VAST.ai is cheaper for GPU-heavy workloads.

1. Create account at [vast.ai](https://vast.ai)
2. Go to Account → API Keys → Create key

```bash
VAST_API_KEY=your-api-key
```

**Cost**: ~$0.10-0.50/hour depending on GPU tier

---

## Step 4: Build the Agent Docker Image

The agent container runs OpenClaw with your configuration.

### 4.1 Build Locally

```bash
cd infra/vast
docker build -t okaydoit/agent:latest .
```

### 4.2 Push to Docker Hub (for Railway)

```bash
docker login
docker push okaydoit/agent:latest
```

Or use your own registry:
```bash
docker tag okaydoit/agent:latest your-registry/agent:latest
docker push your-registry/agent:latest
```

Update `AGENT_IMAGE` in backend/.env:
```bash
AGENT_IMAGE=your-registry/agent:latest
```

---

## Step 5: Frontend Environment

### 5.1 Create Environment File

```bash
# site/.env.local
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
VITE_API_URL=http://localhost:3001    # or production backend URL
```

---

## Step 6: Run Locally

### Terminal 1: Backend
```bash
npm install
npm run dev:backend
```

### Terminal 2: Frontend
```bash
npm run dev:site
```

Open http://localhost:3002

---

## Step 7: Deploy to Production

### 7.1 Deploy Frontend (Vercel)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
cd site
vercel

# Set environment variables in Vercel dashboard
```

The `vercel.json` is already configured.

### 7.2 Deploy Backend (Railway or Render)

**Option A: Railway**

```bash
# Install Railway CLI
npm i -g @railway/cli

# Login and deploy
railway login
railway init
railway up
```

**Option B: Render**

1. Connect GitHub repo to Render
2. Set build command: `npm install && npm run build --workspace=backend`
3. Set start command: `npm run start --workspace=backend`
4. Add environment variables

---

## Step 8: OpenClaw Configuration

OpenClaw is configured via `infra/vast/config/openclaw.default.json`.

Key settings:
- **model.provider**: Which AI to use (openai, anthropic, etc.)
- **server.port**: Gateway port (18789)
- **workspace.path**: Where agent stores memory files
- **integrations**: WhatsApp/Telegram settings (injected via env vars)

The bootstrap script (`infra/vast/bootstrap/setup.sh`) handles:
1. Installing OpenClaw
2. Creating workspace directories
3. Writing configuration
4. Starting the gateway

---

## Verification Checklist

Run through this to verify everything works:

- [ ] Supabase: Can sign up and login
- [ ] Backend: `curl http://localhost:3001/health` returns `{"status":"ok"}`
- [ ] Frontend: Can load http://localhost:3002
- [ ] Create Agent: POST to `/api/agents` creates a record
- [ ] Container: Agent container starts on Railway/VAST
- [ ] Health Check: Agent's `/health` endpoint responds
- [ ] WhatsApp: QR code appears in onboarding flow

---

## Troubleshooting

### "Supabase connection failed"
- Check `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` are correct
- Ensure you ran the schema.sql

### "Railway deployment failed"
- Check your API token has project access
- Verify Docker image exists and is public (or use registry credentials)

### "Agent not becoming active"
- Check Railway/VAST logs for container errors
- Verify OpenClaw is installed correctly in Docker image
- Check the MODEL_API_KEY env var is being passed

### "WhatsApp QR not appearing"
- Agent must be in `active` status first
- Check browser console for SSE connection errors
- Try the poll-based fallback endpoint

---

## Cost Estimates

| Component | Free Tier | Paid |
|-----------|-----------|------|
| Supabase | 500MB database, 50k auth users | $25/mo for more |
| Vercel | Hobby tier for frontend | $20/mo for team |
| Railway | $5 credit/month | ~$5-10/agent/month |
| VAST.ai | None | $0.10-0.50/hour |
| OpenAI | None | ~$0.01-0.10/conversation |

**Typical cost per user**: $5-15/month depending on usage.
**Your margin**: Charge $29/month → profit $15-24/user.

---

## Next Steps

1. Set up Stripe for payments (see `backend/src/api/webhooks.ts`)
2. Add monitoring (Sentry, Datadog)
3. Set up auto-scaling for VAST instances
4. Add usage limits per tier
