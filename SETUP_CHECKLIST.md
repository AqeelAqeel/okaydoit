# OkayDoIt - External Setup Checklist

Everything you need to configure **outside this codebase** before deploying.

---

## 1. Railway Account (Hosting + Database)
**URL:** https://railway.app

### Steps:
1. Create account (GitHub login works)
2. Create new project
3. Add **PostgreSQL** database (click "Add Service" → "Database" → "PostgreSQL")
4. Note your `DATABASE_URL` (auto-generated)
5. Get your **API Token**: Account Settings → Tokens → Create
6. Note your **Project ID** and **Environment ID** from the URL:
   - `https://railway.app/project/[PROJECT_ID]/service/...`
   - Environment ID is in project settings

### You'll get:
```
DATABASE_URL=postgresql://...
RAILWAY_API_TOKEN=xxx
RAILWAY_PROJECT_ID=xxx
RAILWAY_ENVIRONMENT_ID=xxx
```

---

## 2. Stripe Account (Payments)
**URL:** https://dashboard.stripe.com

### Steps:
1. Create account / Sign in
2. **Create a Product:**
   - Products → Add Product
   - Name: "OkayDoIt Runtime"
   - Price: $29/month (recurring)
   - Copy the **Price ID** (starts with `price_`)

3. **Get API Keys:**
   - Developers → API Keys
   - Copy **Secret key** (starts with `sk_`)

4. **Set up Webhook (later, for production):**
   - Developers → Webhooks → Add endpoint
   - URL: `https://your-backend.railway.app/webhooks/stripe`
   - Events: `checkout.session.completed`, `customer.subscription.*`
   - Copy **Webhook signing secret** (starts with `whsec_`)

### You'll get:
```
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_PRICE_ID=price_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx (optional for now)
```

---

## 3. AI Model API Keys (Your Keys for Users)
Pick ONE to start (you can add more later):

### Option A: OpenAI
**URL:** https://platform.openai.com/api-keys
1. Create account / Sign in
2. API Keys → Create new secret key
3. Add billing (pay-as-you-go)

```
OPENAI_API_KEY=sk-xxx
```

### Option B: Anthropic (Claude)
**URL:** https://console.anthropic.com
1. Create account
2. API Keys → Create Key
3. Add billing

```
ANTHROPIC_API_KEY=sk-ant-xxx
```

### Option C: ZhipuAI (GLM-4) - Cheapest
**URL:** https://open.bigmodel.cn
1. Create account
2. Get API key from dashboard

```
GLM_API_KEY=xxx.xxx
```

---

## 4. Google OAuth (Optional - for Calendar/Email)
**URL:** https://console.cloud.google.com

### Steps:
1. Create project (or select existing)
2. APIs & Services → OAuth consent screen
   - User type: External
   - Fill in app name, email
   - Add scopes: `calendar`, `gmail.modify`
3. APIs & Services → Credentials → Create Credentials → OAuth 2.0 Client
   - Application type: Web application
   - Authorized redirect URI: `https://your-backend.railway.app/api/onboarding/integrations/google/callback`
4. Copy Client ID and Secret

### You'll get:
```
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxx
```

---

## 5. Docker Hub (For Agent Image)
**URL:** https://hub.docker.com

### Steps:
1. Create account
2. Create repository: `yourusername/okaydoit-agent`
3. Login locally: `docker login`
4. Build and push:
   ```bash
   cd agent
   docker build -t yourusername/okaydoit-agent:latest .
   docker push yourusername/okaydoit-agent:latest
   ```

---

## Complete .env File

After completing the above, your `backend/.env` should look like:

```bash
# Server
PORT=3001
API_BASE_URL=https://your-backend.railway.app

# Database (from Railway)
DATABASE_URL=postgresql://postgres:xxx@xxx.railway.app:5432/railway

# Railway (for spawning containers)
RAILWAY_API_TOKEN=xxx
RAILWAY_PROJECT_ID=xxx
RAILWAY_ENVIRONMENT_ID=xxx

# Stripe
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_PRICE_ID=price_xxx

# AI Model Keys (at least one)
OPENAI_API_KEY=sk-xxx
# ANTHROPIC_API_KEY=sk-ant-xxx
# GLM_API_KEY=xxx

# Default model for non-BYOK users
MODEL_API_KEY=${OPENAI_API_KEY}
MODEL_BASE_URL=https://api.openai.com/v1
MODEL_NAME=gpt-4o

# Google OAuth (optional)
# GOOGLE_CLIENT_ID=xxx
# GOOGLE_CLIENT_SECRET=xxx
```

---

## Deployment Order

1. ✅ Set up Railway + PostgreSQL
2. ✅ Run database schema: `psql $DATABASE_URL -f backend/src/db/schema.sql`
3. ✅ Set up Stripe + create product
4. ✅ Get AI API key(s)
5. ✅ Build + push Docker image
6. ✅ Deploy backend to Railway
7. ✅ Deploy web to Railway (or Vercel)
8. ✅ Test the flow

---

## Cost Summary

| Service | Cost |
|---------|------|
| Railway (backend + db) | ~$10/mo |
| Per-user container | ~$5-10/mo each |
| OpenAI API | ~$0.01-0.10 per conversation |
| Stripe | 2.9% + $0.30 per transaction |

**Break-even at ~$20/user/month**

---

## Quick Commands

```bash
# Install dependencies
npm install

# Set up database
psql $DATABASE_URL -f backend/src/db/schema.sql

# Run locally
npm run dev

# Deploy to Railway
cd backend && railway up
cd ../web && railway up
```
