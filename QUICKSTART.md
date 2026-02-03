# OkayDoIt - Quickstart Guide

## The Fastest Path to Launch

### Architecture (Simplified)

```
User → Web App → Backend (Railway) → Spawns per-user OpenClaw container
                                            ↓
                                    User scans WhatsApp QR
                                            ↓
                                    Agent uses user's API key (BYOK)
                                    or your API key (pass-through)
```

### No GPUs needed. No model weights. Just API calls.

---

## Step 1: Set Up Railway Project (5 minutes)

1. Create account at [railway.app](https://railway.app)
2. Create new project
3. Add PostgreSQL database
4. Note your project ID and environment ID

```bash
# Get these from Railway dashboard
RAILWAY_PROJECT_ID=xxx
RAILWAY_ENVIRONMENT_ID=xxx
RAILWAY_API_TOKEN=xxx  # From account settings
```

---

## Step 2: Deploy Backend (5 minutes)

```bash
# In the backend directory
cd backend

# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Link to project
railway link

# Deploy
railway up
```

Backend auto-deploys and gets a URL like `https://okaydoit-backend.up.railway.app`

---

## Step 3: Deploy Web App (5 minutes)

```bash
cd web

# Link to same project
railway link

# Deploy
railway up
```

Gets URL like `https://okaydoit.up.railway.app`

---

## Step 4: Push Agent Image to Docker Hub (5 minutes)

```bash
cd agent

# Build
docker build -t yourusername/okaydoit-agent:latest .

# Push
docker push yourusername/okaydoit-agent:latest
```

Update `railway-service.ts` to use your image name.

---

## Step 5: Configure Environment Variables

In Railway dashboard, set:

```
DATABASE_URL=<auto-provided>
MODEL_API_KEY=<your GLM or OpenAI key, or leave empty for BYOK>
MODEL_BASE_URL=https://open.bigmodel.cn/api/paas/v4
MODEL_NAME=glm-4
RAILWAY_API_TOKEN=<your token>
RAILWAY_PROJECT_ID=<your project>
RAILWAY_ENVIRONMENT_ID=<your env>
```

---

## How It Works

1. User clicks "Create Agent" on web app
2. Backend creates a new Railway service (container) with OpenClaw
3. Container starts in ~30 seconds
4. User scans WhatsApp QR code
5. They can now text their agent

---

## Revenue Model Options

### Option A: BYOK (Zero cost to you)
- User provides their own OpenAI/Claude/GLM API key
- They pay their own API bills
- You charge subscription for the platform ($9-29/mo)

### Option B: Metered (Pass-through + markup)
- You provide API key
- Track token usage per user
- Charge: base subscription + API usage (at 1.5-2x your cost)

### Option C: Flat Rate (Predictable)
- You provide API key
- Set usage limits per tier
- Charge flat monthly rate ($29/99/199)

---

## Cost Breakdown (per user)

| Component | Cost | Notes |
|-----------|------|-------|
| Railway container | ~$5-10/mo | Sleeps when idle |
| API tokens (if you pay) | ~$1-10/mo | Depends on usage |
| Database (shared) | $5/mo total | Split across users |

**Break-even at ~$15-20/user/month**

---

## Next Steps

1. [ ] Create Railway account
2. [ ] Set up PostgreSQL
3. [ ] Deploy backend
4. [ ] Deploy web app
5. [ ] Push agent Docker image
6. [ ] Test the flow
7. [ ] Add Stripe for payments

---

## Want Local Models Instead?

If you want to run open-source models (Llama, Mistral) locally:

1. Use VAST.ai or RunPod instead of Railway
2. Download model weights in bootstrap script
3. Use ollama or vLLM for inference
4. Higher cost (~$200/user/mo) but no API dependency

This is more complex - recommend starting with API models first.
